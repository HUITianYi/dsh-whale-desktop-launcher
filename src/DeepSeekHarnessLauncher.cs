using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.NetworkInformation;
using System.Threading;
using System.Windows.Forms;

internal static class DeepSeekHarnessLauncher
{
    private sealed class LauncherConfig
    {
        public string Url;
        public string LaunchScript;
    }

    [STAThread]
    private static void Main()
    {
        Application.EnableVisualStyles();

        try
        {
            LauncherConfig config = ReadConfig();
            EnsureServer(config);
            LaunchAppWindow(config.Url);
        }
        catch (Exception error)
        {
            MessageBox.Show(
                error.Message,
                "DeepSeek Harness",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
        }
    }

    private static LauncherConfig ReadConfig()
    {
        string configPath = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
            ".dsh",
            "whale-desktop-launcher",
            "launcher.ini");

        if (!File.Exists(configPath))
        {
            throw new InvalidOperationException(
                "Launcher configuration is missing. Install the dsh-whale-desktop-launcher plugin and restart dsh web.");
        }

        LauncherConfig config = new LauncherConfig();
        foreach (string rawLine in File.ReadAllLines(configPath))
        {
            string line = rawLine.Trim();
            if (line.Length == 0 || line.StartsWith("#", StringComparison.Ordinal))
            {
                continue;
            }

            int separator = line.IndexOf('=');
            if (separator < 1)
            {
                continue;
            }

            string key = line.Substring(0, separator).Trim();
            string value = line.Substring(separator + 1).Trim();
            if (key.Equals("Url", StringComparison.OrdinalIgnoreCase))
            {
                config.Url = value;
            }
            else if (key.Equals("LaunchScript", StringComparison.OrdinalIgnoreCase))
            {
                config.LaunchScript = value;
            }
        }

        Uri parsedUrl;
        if (String.IsNullOrEmpty(config.Url) || !Uri.TryCreate(config.Url, UriKind.Absolute, out parsedUrl))
        {
            throw new InvalidOperationException("Launcher configuration contains an invalid Url value.");
        }
        if (String.IsNullOrEmpty(config.LaunchScript) || !File.Exists(config.LaunchScript))
        {
            throw new InvalidOperationException("Launcher configuration points to a missing launch script.");
        }

        return config;
    }

    private static void EnsureServer(LauncherConfig config)
    {
        if (IsDshReady(config.Url))
        {
            return;
        }

        int port = new Uri(config.Url).Port;
        if (IsPortInUse(port))
        {
            DateTime occupiedDeadline = DateTime.UtcNow.AddSeconds(15);
            while (DateTime.UtcNow < occupiedDeadline)
            {
                if (IsDshReady(config.Url))
                {
                    return;
                }
                Thread.Sleep(500);
            }
            throw new InvalidOperationException(
                "The configured port is occupied but does not serve a healthy DeepSeek Harness page.");
        }

        string commandProcessor = Environment.GetEnvironmentVariable("ComSpec");
        if (String.IsNullOrEmpty(commandProcessor))
        {
            commandProcessor = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "cmd.exe");
        }

        ProcessStartInfo serverInfo = new ProcessStartInfo();
        serverInfo.FileName = commandProcessor;
        serverInfo.Arguments = "/d /s /c \"\"" + config.LaunchScript + "\"\"";
        serverInfo.WorkingDirectory = Path.GetDirectoryName(config.LaunchScript);
        serverInfo.UseShellExecute = false;
        serverInfo.CreateNoWindow = true;
        serverInfo.WindowStyle = ProcessWindowStyle.Hidden;

        Process server = Process.Start(serverInfo);
        if (server == null)
        {
            throw new InvalidOperationException("DeepSeek Harness could not be started.");
        }

        DateTime deadline = DateTime.UtcNow.AddSeconds(60);
        while (DateTime.UtcNow < deadline && !server.HasExited)
        {
            if (IsDshReady(config.Url))
            {
                return;
            }
            Thread.Sleep(500);
        }

        throw new InvalidOperationException("DeepSeek Harness failed to become ready.");
    }

    private static bool IsDshReady(string url)
    {
        try
        {
            HttpWebRequest request = (HttpWebRequest)WebRequest.Create(url);
            request.Method = "GET";
            request.Timeout = 2000;
            request.ReadWriteTimeout = 2000;
            request.Proxy = null;

            using (HttpWebResponse response = (HttpWebResponse)request.GetResponse())
            using (StreamReader reader = new StreamReader(response.GetResponseStream()))
            {
                string body = reader.ReadToEnd();
                return response.StatusCode == HttpStatusCode.OK && body.Contains("id=\"root\"");
            }
        }
        catch
        {
            return false;
        }
    }

    private static bool IsPortInUse(int port)
    {
        return IPGlobalProperties.GetIPGlobalProperties()
            .GetActiveTcpListeners()
            .Any(endpoint => endpoint.Port == port);
    }

    private static void LaunchAppWindow(string url)
    {
        string browserPath = FindBrowser();
        if (browserPath == null)
        {
            throw new InvalidOperationException("Microsoft Edge or Google Chrome was not found.");
        }

        ProcessStartInfo browserInfo = new ProcessStartInfo();
        browserInfo.FileName = browserPath;
        browserInfo.Arguments =
            "--app=" + url +
            " --start-maximized --no-first-run --disable-features=msEdgeSidebarV2";
        browserInfo.UseShellExecute = false;
        Process.Start(browserInfo);
    }

    private static string FindBrowser()
    {
        string[] candidates = new string[]
        {
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
                @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                @"Google\Chrome\Application\chrome.exe"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
                @"Google\Chrome\Application\chrome.exe"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                @"Google\Chrome\Application\chrome.exe")
        };

        return candidates.FirstOrDefault(File.Exists);
    }
}
