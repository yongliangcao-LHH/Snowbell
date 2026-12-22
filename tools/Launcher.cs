using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

#if LAB
[assembly: AssemblyTitle("Snowbell Valley - Dragon Lab")]
#elif PARENT
[assembly: AssemblyTitle("Snowbell Valley - Parent Mode")]
#else
[assembly: AssemblyTitle("Snowbell Valley")]
#endif
[assembly: AssemblyDescription("Offline game launcher")]
[assembly: AssemblyProduct("Snowbell Valley")]
[assembly: AssemblyVersion("1.13.0.0")]
[assembly: AssemblyFileVersion("1.13.0.0")]
[assembly: AssemblyInformationalVersion("1.13.0")]

internal static class Launcher
{
    const string Title = "Snowbell Valley";

    static string FindBrowser(string relativePath)
    {
        string[] roots = {
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)
        };
        foreach (string root in roots)
        {
            if (String.IsNullOrWhiteSpace(root)) continue;
            string path = Path.Combine(root, relativePath);
            if (File.Exists(path)) return path;
        }
        return null;
    }

    static string FileUrl(string file)
    {
        return new Uri(Path.GetFullPath(file), UriKind.Absolute).AbsoluteUri;
    }

    static ProcessStartInfo Prepare(string folder, string fragment)
    {
        string page = Path.Combine(folder, "index.html");
        if (!File.Exists(page))
            throw new FileNotFoundException("Extract the entire Snowbell folder first. Keep this launcher next to index.html.");

        string browser = FindBrowser(@"Google\Chrome\Application\chrome.exe")
                      ?? FindBrowser(@"Microsoft\Edge\Application\msedge.exe");
        if (browser == null)
            throw new FileNotFoundException("Please open index.html in a recent browser, or install Chrome or Microsoft Edge.");

        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        if (String.IsNullOrWhiteSpace(local))
            throw new DirectoryNotFoundException("Windows could not locate the local game data folder.");

        // A persistent, separate user-data directory keeps the game out of personal browser windows.
        string profile = Path.Combine(local, "Snowbell Valley", Path.GetFileNameWithoutExtension(browser));
        string url = FileUrl(page);
#if LAB
        profile += "-dragon-lab";
        url += "?mode=lab";
#elif PARENT
        profile += "-parent";
        url += "?mode=parent";
#endif
        url += fragment;
        // Leave true fullscreen to the game so players can also restore a window.
        var area = Screen.PrimaryScreen.WorkingArea;
        int width = Math.Min(1600, Math.Max(640, area.Width * 9 / 10));
        int height = Math.Min(1000, Math.Max(400, area.Height * 9 / 10));
        string flags = "--no-first-run --no-default-browser-check --disable-sync --disable-background-networking "
                     + "--disable-background-mode --window-size=" + width + "," + height + " "
                     + "--user-data-dir=\"" + profile + "\" --app=\"" + url + "\"";
        return new ProcessStartInfo(browser, flags) {
            WorkingDirectory = Path.GetDirectoryName(browser),
            UseShellExecute = false,
            WindowStyle = ProcessWindowStyle.Normal
        };
    }

    [STAThread]
    static int Main(string[] args)
    {
        bool check = args.Length == 1 && args[0] == "--check";
        try
        {
            string folder = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
#if LAB
            const string mode = "lab";
#elif PARENT
            const string mode = "parent";
#else
            const string mode = "standard";
#endif
            string settings = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Snowbell Valley");
            using (var bridge = check ? null : new SkillBridge(settings, mode))
            {
                ProcessStartInfo start = Prepare(folder, check ? "" : bridge.Fragment);
                if (check)
                {
                    string sample = Path.Combine(folder, "\u96ea\u94c3 # 50% & 1", "index.html");
                    if (new Uri(FileUrl(sample)).LocalPath != sample)
                        throw new InvalidOperationException("Local game URL did not round-trip.");
                    Console.WriteLine(start.FileName);
                    Console.WriteLine(start.Arguments);
                    return 0;
                }
                using (Process browser = Process.Start(start))
                {
                    if (browser == null) throw new InvalidOperationException("The game window could not be started.");
                }
                bridge.Run();
                return 0;
            }
        }
        catch (Exception ex)
        {
            if (check) Console.Error.WriteLine(ex.Message);
            else MessageBox.Show(ex.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Information);
            return 1;
        }
    }
}
