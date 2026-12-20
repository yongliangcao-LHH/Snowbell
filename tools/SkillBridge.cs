using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;

// The three browser profiles never need to read one another's storage. Each
// launcher exposes one capability URL on loopback for this window's lifetime.
// Only the laboratory can write. No file names or executable content from JS.
internal sealed class SkillBridge : IDisposable
{
    const int Limit = 131072;
    readonly TcpListener socket = new TcpListener(IPAddress.Loopback, 0);
    readonly string secret = "/" + Guid.NewGuid().ToString("N");
    readonly string file, mode;
    readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = Limit, RecursionLimit = 8 };
    DateTime deadline;
    string host;
    public SkillBridge(string directory, string profile)
    {
        mode = profile;
        file = Path.Combine(directory, "skill-settings-v1.json");
        socket.Start(8);
        host = "127.0.0.1:" + ((IPEndPoint)socket.LocalEndpoint).Port;
        deadline = DateTime.UtcNow.AddMinutes(2);
    }
    public string Fragment { get { return "#skills=" + host.Substring(10) + secret; } }
    public void Dispose() { socket.Stop(); }
    public void Run()
    {
        while (DateTime.UtcNow < deadline)
        {
            if (!socket.Pending()) { Thread.Sleep(75); continue; }
            try
            {
                using (var client = socket.AcceptTcpClient())
                {
                    client.ReceiveTimeout = client.SendTimeout = 2500;
                    using (var stream = client.GetStream()) Handle(stream);
                }
            }
            catch (IOException) { }
            catch (SocketException) { }
        }
    }
    static string Line(Stream s)
    {
        var text = new StringBuilder();
        for (int b; (b = s.ReadByte()) != -1 && text.Length < 4096; )
        {
            if (b == 10) return text.ToString().TrimEnd('\r');
            if (b > 127) throw new IOException();
            text.Append((char)b);
        }
        throw new IOException();
    }
    static void Reply(Stream s, string status, string data)
    {
        byte[] body = Encoding.UTF8.GetBytes(data);
        byte[] head = Encoding.ASCII.GetBytes("HTTP/1.1 " + status + "\r\nConnection: close\r\n" +
            "Cache-Control: no-store\r\nContent-Type: application/json; charset=utf-8\r\n" +
            "Access-Control-Allow-Origin: null\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\n" +
            "Access-Control-Allow-Headers: content-type\r\nAccess-Control-Allow-Private-Network: true\r\n" +
            "Content-Length: " + body.Length + "\r\n\r\n");
        s.Write(head, 0, head.Length);
        s.Write(body, 0, body.Length);
    }
    void Handle(NetworkStream stream)
    {
        string[] request = Line(stream).Split(' ');
        if (request.Length != 3 || (request[1] != secret && request[1] != secret + "/close")) return;
        var h = new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        for (int n = 0; ; n++)
        {
            string line = Line(stream);
            if (line.Length == 0) break;
            int colon = line.IndexOf(':');
            if (n >= 64 || colon <= 0) return;
            h[line.Substring(0, colon)] = line.Substring(colon+1).Trim();
        }
        if (!h.ContainsKey("Host") || h["Host"] != host || !h.ContainsKey("Origin") || h["Origin"] != "null") return;
        if (request[0] == "OPTIONS") { Reply(stream, "204 No Content", ""); return; }
        if (request[1] == secret + "/close")
        {
            deadline = DateTime.UtcNow.AddSeconds(12);
            Reply(stream, "204 No Content", ""); return;
        }
        deadline = DateTime.UtcNow.AddMinutes(4);
        string update = null;
        if (request[0] == "POST" && mode == "lab")
        {
            int size;
            if (!h.ContainsKey("Content-Length") || !Int32.TryParse(h["Content-Length"],out size) || size < 2 || size > Limit) return;
            byte[] input = new byte[size];
            for (int i = 0, read; i < size; i += read)
            {
                read = stream.Read(input, i, size - i);
                if (read <= 0) return;
            }
            update = Encoding.UTF8.GetString(input);
        }
        else if (request[0] != "GET") { Reply(stream, "403 Forbidden", "{}"); return; }
        string result;
        try { result = Exchange(update); }
        catch (Exception) { Reply(stream, "400 Bad Request", "{}"); return; }
        Reply(stream, "200 OK", result);
    }
    static void Number(object n)
    {
        if (!(n is int || n is decimal || n is double)) throw new InvalidDataException();
        double value = Convert.ToDouble(n);
        if (value < 0 || value > 100000 || Double.IsNaN(value)) throw new InvalidDataException();
    }
    static void Verify(Dictionary<string,object> entries)
    {
        if (entries == null || entries.Count > 3) throw new InvalidDataException();
        foreach (var target in entries)
        {
            if (target.Key != "standard" && target.Key != "lab" && target.Key != "parent") throw new InvalidDataException();
            var fields = target.Value as Dictionary<string,object>;
            if (fields == null || fields.Count > 512) throw new InvalidDataException();
            foreach (var f in fields)
            {
                if (!System.Text.RegularExpressions.Regex.IsMatch(f.Key, @"^[a-z]+\.[a-zA-Z]+$")) throw new InvalidDataException();
                var array = f.Value as object[];
                if (array == null) Number(f.Value);
                else
                {
                    if (array.Length > 15) throw new InvalidDataException();
                    foreach (object n in array) Number(n);
                }
            }
        }
    }
    string Exchange(string update)
    {
        using (var gate = new Mutex(false, @"Local\SnowbellValleySkillSettingsV1"))
        {
            try { if (!gate.WaitOne(2000)) throw new IOException(); }
            catch (AbandonedMutexException) { }
            try
            {
                var sets = new Dictionary<string,object>();
                if (File.Exists(file))
                {
                    if (new FileInfo(file).Length > Limit) throw new InvalidDataException();
                    sets = json.DeserializeObject(File.ReadAllText(file)) as Dictionary<string,object>;
                    Verify(sets);
                }
                if (update != null)
                {
                    var changes = json.DeserializeObject(update) as Dictionary<string,object>;
                    Verify(changes);
                    foreach (var entry in changes) sets[entry.Key] = entry.Value;
                    string data = json.Serialize(sets);
                    if (data.Length > Limit) throw new InvalidDataException();
                    Directory.CreateDirectory(Path.GetDirectoryName(file));
                    string temp = file + "." + Guid.NewGuid().ToString("N") + ".tmp";
                    try
                    {
                        File.WriteAllText(temp, data);
                        if (File.Exists(file)) File.Replace(temp, file, null);
                        else File.Move(temp, file);
                    }
                    finally { if (File.Exists(temp)) File.Delete(temp); }
                }
                if (mode != "lab")
                {
                    var single = new Dictionary<string,object>();
                    if (sets.ContainsKey(mode)) single[mode] = sets[mode];
                    sets = single;
                }
                return json.Serialize(sets);
            }
            finally { gate.ReleaseMutex(); }
        }
    }
}
