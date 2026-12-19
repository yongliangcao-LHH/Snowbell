# Rebuild local dialogue using Windows SAPI and Microsoft Zira Desktop.
# Run with: powershell.exe -NoProfile -File .\tools\voice.ps1
[CmdletBinding()]
param([switch]$MissingOnly, [string[]]$Refresh = @())
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $root 'voice'
$source = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $root 'audio.js')
$manifest = [regex]::Match($source, '(?s)const lines = (\{.*?\});')
if (-not $manifest.Success) { throw 'The audio.js voice list could not be read.' }
$roles = ConvertFrom-Json -InputObject $manifest.Groups[1].Value
$null = [System.IO.Directory]::CreateDirectory($outDir)

# SAPI pads short statements with as much as 800 ms of silence. Keep the
# consonants and trim only quiet ends. Level clips and write canonical PCM.
if (-not ('SnowbellClip' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Text;

public static class SnowbellClip {
    public static void Write(string path, byte[] pcm) {
        int n = pcm.Length / 2;
        short[] samples = new short[n];
        Buffer.BlockCopy(pcm, 0, samples, 0, n * 2);
        int first = n, last = 0, peak = 0;
        double energy = 0;
        for (int i = 0; i < n; i++) {
            int a = Math.Abs((int)samples[i]);
            if (a > 45) {
                first = Math.Min(first, i);
                last = i;
            }
            peak = Math.Max(peak, a);
            energy += a * a;
        }
        if (peak < 1000 || last <= first) throw new InvalidDataException(path);
        double gain = Math.Min(28500.0 / peak, 3800.0 / Math.Sqrt(energy / (last - first + 1)));
        first = Math.Max(0, first - 720);
        last = Math.Min(n, last + 1920);
        int bytes = (last - first) * 2;
        using (BinaryWriter w = new BinaryWriter(File.Create(path), Encoding.ASCII)) {
            w.Write(Encoding.ASCII.GetBytes("RIFF"));
            w.Write(bytes + 36);
            w.Write(Encoding.ASCII.GetBytes("WAVEfmt "));
            w.Write(16);
            w.Write((short)1);
            w.Write((short)1);
            w.Write(16000);
            w.Write(32000);
            w.Write((short)2);
            w.Write((short)16);
            w.Write(Encoding.ASCII.GetBytes("data"));
            w.Write(bytes);
            for (int i = first; i < last; i++) {
                double fade = Math.Min(1, Math.Min(i - first, last - 1 - i) / 128.0);
                w.Write((short)Math.Round(samples[i] * gain * fade));
            }
        }
    }
}
'@
}

$speaker = New-Object -ComObject SAPI.SpVoice
$tokens = $speaker.GetVoices('Name=Microsoft Zira Desktop')
if ($tokens.Count -eq 0) { throw 'Microsoft Zira Desktop must be available to regenerate these English files.' }
$speaker.Voice = $tokens.Item(0)
$fmt = New-Object -ComObject SAPI.SpAudioFormat
$fmt.Type = 18 # SAFT16kHz16BitMono
$count = 0
foreach ($role in $roles.PSObject.Properties) {
    $index = 0
    $prefix = if ($role.Name -eq 'asuka') { 'nova' } else { $role.Name }
    $pitch, $rate = switch ($role.Name) {
        'asuka' { 4, 0 }
        'ana'   { 3, -1 }
        'saber' { -2, 0 }
        'lan'   { 0, -2 }
        default { 1, -1 }
    }
    foreach ($text in $role.Value) {
        $index++
        $file = '{0}-{1:d2}.wav' -f $prefix, $index
        if ($MissingOnly -and ($file -notin $Refresh) -and (Test-Path -LiteralPath (Join-Path $outDir $file))) { continue }
        $memory = New-Object -ComObject SAPI.SpMemoryStream
        $memory.Format = $fmt
        $speaker.AudioOutputStream = $memory
        $safe = [Security.SecurityElement]::Escape($text)
        # Give both names first-syllable stress in the English dialogue.
        $safe = $safe.Replace('Asuka', '<pron sym="aa 1 s k ax">Asuka</pron>')
        $safe = $safe.Replace('Ana', '<pron sym="aa 1 n ax">Ana</pron>')
        $safe = $safe.Replace('Lan', '<pron sym="l aa 1 n">Lan</pron>')
        $xml = '<pitch absmiddle="{0}"><rate absspeed="{1}">{2}</rate></pitch>' -f $pitch, $rate, $safe
        $null = $speaker.Speak($xml, 8) # SVSFIsXML
        if ($memory.Format.Type -ne 18) { throw 'Unexpected SAPI sample format.' }
        [SnowbellClip]::Write((Join-Path $outDir $file), $memory.GetData())
        $count++
    }
}
Write-Output "Generated $count dialogue clips in $outDir"
