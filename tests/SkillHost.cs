using System;
public static class SkillHost
{
    public static void Main(string[] args)
    {
        using (var host = new SkillBridge(args[0], args[1]))
        {
            Console.WriteLine(host.Fragment);
            Console.Out.Flush();
            host.Run();
        }
    }
}
