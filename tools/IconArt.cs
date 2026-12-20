// Builds a multi-resolution Windows icon using only GDI+ and the .NET Framework.
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

static class IconArt
{
    static GraphicsPath Tile()
    {
        var p = new GraphicsPath();
        p.AddArc(5, 5, 112, 112, 180, 90);
        p.AddArc(139, 5, 112, 112, 270, 90);
        p.AddArc(139, 139, 112, 112, 0, 90);
        p.AddArc(5, 139, 112, 112, 90, 90);
        p.CloseFigure();
        return p;
    }

    static PointF Mix(PointF a, PointF b, float t)
    {
        return new PointF(a.X + (b.X - a.X) * t, a.Y + (b.Y - a.Y) * t);
    }

    static GraphicsPath Star()
    {
        var points = new PointF[10];
        for (int i = 0; i < 10; i++)
        {
            double angle = (i * 36 - 99) * Math.PI / 180;
            int radius = (i % 2 == 0) ? 111 : 59;
            points[i] = new PointF(128 + (float)(radius * Math.Cos(angle)),
                                   129 + (float)(radius * Math.Sin(angle)));
        }
        var p = new GraphicsPath();
        for (int i = 0; i < 10; i++)
        {
            var tip = points[i];
            float t = (i % 2 == 0) ? 0.29f : 0.12f;
            p.AddBezier(Mix(tip, points[(i + 9) % 10], t), tip, tip,
                        Mix(tip, points[(i + 1) % 10], t));
        }
        p.CloseFigure();
        return p;
    }

    static void Glint(Graphics g, float x, float y, float r)
    {
        using (var p = new GraphicsPath())
        {
            p.AddBezier(x, y-r, x+r*.14f, y-r*.18f, x+r*.14f, y-r*.18f, x+r*.8f, y);
            p.AddBezier(x+r*.8f, y, x+r*.14f, y+r*.18f, x+r*.14f, y+r*.18f, x, y+r);
            p.AddBezier(x, y+r, x-r*.14f, y+r*.18f, x-r*.14f, y+r*.18f, x-r*.8f, y);
            p.AddBezier(x-r*.8f, y, x-r*.14f, y-r*.18f, x-r*.14f, y-r*.18f, x, y-r);
            g.FillPath(Brushes.White, p);
        }
    }

    static void DrawParent(Graphics g, GraphicsPath tile, int size)
    {
        // The dragon's sunset colors distinguish this shortcut from the blue star.
        using (var bg = new LinearGradientBrush(new Point(99, 0), new Point(158, 256),
                                                Color.Coral, Color.Indigo))
        using (var border = new Pen(Color.FromArgb(90, 15, 60), 5))
        {
            bg.WrapMode = WrapMode.TileFlipXY;
            bg.InterpolationColors = new ColorBlend {
                Colors = new [] { Color.FromArgb(255, 112, 57), Color.FromArgb(201, 32, 65),
                                  Color.FromArgb(112, 16, 70), Color.FromArgb(62, 17, 67) },
                Positions = new [] { 0f, .38f, .8f, 1f }
            };
            g.FillPath(bg, tile);
            g.DrawPath(border, tile);
        }
        if (size >= 32)
        {
            var frame = g.Save();
            g.SetClip(tile);
            using (var shine = new SolidBrush(Color.FromArgb(34, 255, 245, 211)))
                g.FillEllipse(shine, -125, -140, 371, 235);
            using (var rim = new Pen(Color.FromArgb(128, 255, 194, 137), 5))
            {
                g.TranslateTransform(7, 7);
                g.ScaleTransform(.945f, .945f);
                g.DrawPath(rim, tile);
            }
            g.Restore(frame);
        }

        // Keep the three peaks and the spaces between them large at taskbar sizes.
        bool small = size < 32;
        using (var crown = new GraphicsPath())
        using (var gold = new LinearGradientBrush(new Point(128, 24), new Point(128, 207),
                                                  Color.LightYellow, Color.Orange))
        using (var edge = new Pen(Color.FromArgb(255, 250, 176), small ? 8 : 5))
        using (var shadow = new Pen(Color.FromArgb(126, 56, 6, 45), 14))
        {
            edge.LineJoin = shadow.LineJoin = LineJoin.Round;
            int tip = small ? 65 : 79, notch = small ? 128 : 119;
            crown.AddLine(28, tip, 85, notch);
            crown.AddLine(85, notch, 128, 40);
            crown.AddLine(128, 40, 171, notch);
            crown.AddLine(171, notch, 228, tip);
            crown.AddLine(228, tip, 199, 180);
            crown.AddBezier(199, 180, 152, 174, 104, 174, 57, 180);
            crown.CloseFigure();
            gold.WrapMode = WrapMode.TileFlipXY;
            gold.InterpolationColors = new ColorBlend {
                Colors = new [] { Color.FromArgb(255, 255, 199), Color.FromArgb(255, 234, 88),
                                  Color.FromArgb(255, 169, 26), Color.FromArgb(251, 114, 15) },
                Positions = new [] { 0f, .54f, .82f, 1f }
            };
            var drop = g.Save();
            g.TranslateTransform(0, 7);
            g.DrawPath(shadow, crown);
            g.Restore(drop);
            g.FillPath(gold, crown);
            if (!small)
            {
                using (var shine = new SolidBrush(Color.FromArgb(122, 255, 255, 181)))
                {
                    g.FillPolygon(shine, new [] { new Point(128, 41), new Point(128, 149), new Point(85, 119) });
                    g.FillPolygon(shine, new [] { new Point(28, 79), new Point(93, 167), new Point(57, 178) });
                    g.FillPolygon(shine, new [] { new Point(228, 79), new Point(189, 159), new Point(171, 119) });
                }
            }
            g.DrawPath(edge, crown);
            using (var band = new Pen(gold, small ? 20 : 18))
            using (var lip = new Pen(Color.FromArgb(255, 254, 187), 5))
            {
                band.StartCap = band.EndCap = lip.StartCap = lip.EndCap = LineCap.Round;
                g.DrawBezier(band, 63, 204, 104, 198, 152, 198, 193, 204);
                if (!small) g.DrawBezier(lip, 62, 197, 104, 191, 152, 191, 194, 197);
            }
            if (small) return;

            using (var jewel = new LinearGradientBrush(new Point(128, 105), new Point(128, 168),
                                                      Color.FromArgb(255, 104, 107), Color.FromArgb(159, 7, 70)))
            {
                var diamond = new [] { new Point(128, 104), new Point(151, 136),
                                       new Point(128, 167), new Point(105, 136) };
                g.FillPolygon(jewel, diamond);
                g.DrawPolygon(edge, diamond);
                Glint(g, 122, 129, 9);
            }
            foreach (var p in new [] { new Point(29, 79), new Point(128, 41), new Point(227, 79) })
            {
                g.FillEllipse(gold, p.X-10, p.Y-10, 20, 20);
                g.DrawEllipse(edge, p.X-10, p.Y-10, 20, 20);
            }
            Glint(g, 72, 56, 16);
            Glint(g, 186, 77, 11);
            if (size >= 64) Glint(g, 191, 196, 18);
        }
    }

    static void DrawGame(Graphics g, GraphicsPath tile, int size)
    {
        using (var star = Star())
        {
            using (var bg = new LinearGradientBrush(new Point(50, 8), new Point(175, 244),
                       Color.FromArgb(39, 192, 245), Color.FromArgb(89, 39, 184)))
            using (var edge = new Pen(Color.FromArgb(72, 38, 155), 5))
            {
                bg.InterpolationColors = new ColorBlend {
                    Colors = new [] { Color.FromArgb(61, 207, 248), Color.FromArgb(68, 106, 244),
                                      Color.FromArgb(116, 62, 221), Color.FromArgb(80, 43, 170) },
                    Positions = new [] { 0f, .40f, .77f, 1f }
                };
                g.FillPath(bg, tile);
                g.DrawPath(edge, tile);
            }
            var saved = g.Save();
            g.SetClip(tile);
            using (var light = new SolidBrush(Color.FromArgb(45, 234, 255, 255)))
                g.FillEllipse(light, -95, -83, 294, 178);
            using (var edge = new Pen(Color.FromArgb(96, 224, 239, 255), 6))
            {
                g.TranslateTransform(128, 128);
                g.ScaleTransform(.954f, .954f);
                g.TranslateTransform(-128, -128);
                g.DrawPath(edge, tile);
            }
            g.Restore(saved);
            saved = g.Save();
            g.TranslateTransform(1, 8);
            using (var shadow = new SolidBrush(Color.FromArgb(108, 39, 27, 113)))
            using (var outline = new Pen(shadow, 11))
            {
                g.FillPath(shadow, star);
                g.DrawPath(outline, star);
            }
            g.Restore(saved);
            using (var gold = new LinearGradientBrush(new Point(101, 12), new Point(144, 229),
                                                        Color.LightYellow, Color.Orange))
            using (var stroke = new Pen(Color.FromArgb(255, 246, 197), 5.5f))
            {
                gold.InterpolationColors = new ColorBlend {
                    Colors = new [] { Color.FromArgb(255, 252, 191), Color.FromArgb(255, 222, 72),
                                      Color.FromArgb(255, 153, 29) },
                    Positions = new [] {0f, .48f, 1f}
                };
                g.FillPath(gold, star);
                saved = g.Save();
                g.SetClip(star);
                using (var light = new SolidBrush(Color.FromArgb(90, 255, 255, 205)))
                    g.FillEllipse(light, -15, -17, 204, 145);
                g.Restore(saved);
                g.DrawPath(stroke, star);
            }
            if (size >= 32) {
                Glint(g, 194, 51, 23);
                Glint(g, 47, 169, 17);
                Glint(g, 118, 91, 13);
                g.FillEllipse(Brushes.White, 43, 52, 8, 8);
                g.FillEllipse(Brushes.White, 211, 181, 7, 7);
            }
        }
    }

    static void DrawLab(Graphics g, GraphicsPath tile)
    {
        using (var sky = new LinearGradientBrush(new Rectangle(0,0,256,256), Color.FromArgb(53,31,98), Color.FromArgb(37,130,160), 70f))
            g.FillPath(sky, tile);
        using (var glass = new GraphicsPath())
        using (var line = new Pen(Color.FromArgb(255,246,208), 13))
        using (var liquid = new LinearGradientBrush(new Rectangle(0,128,256,100), Color.Cyan, Color.MediumSeaGreen, 90f))
        {
            glass.AddLines(new PointF[] {new PointF(102,46),new PointF(102,98),new PointF(47,186)});
            glass.AddBezier(47,186,36,206,52,216,76,216);
            glass.AddLine(76,216,180,216);
            glass.AddBezier(180,216,204,216,220,206,209,186);
            glass.AddLines(new PointF[]{new PointF(209,186),new PointF(154,98),new PointF(154,46)});
            glass.CloseFigure();
            g.SetClip(glass);
            g.FillEllipse(liquid, 0, 132, 290, 150);
            g.ResetClip();
            line.LineJoin=LineJoin.Round;
            g.DrawPath(line,glass);
            line.StartCap=line.EndCap=LineCap.Round;
            g.DrawLine(line,85,46,171,46);
            Glint(g,194,84,34); Glint(g,110,164,25);
        }
    }

    static byte[] Draw(int size, bool parent, bool lab)
    {
        int scale = size < 64 ? 8 : 4;
        using (var high = new Bitmap(size * scale, size * scale, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(high))
        using (var tile = Tile())
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.ScaleTransform(high.Width/256f, high.Height/256f);
            if (lab) DrawLab(g, tile);
            else if (parent) DrawParent(g, tile, size);
            else DrawGame(g, tile, size);
            using (var small = new Bitmap(size, size, PixelFormat.Format32bppArgb))
            using (var s = Graphics.FromImage(small))
            using (var ms = new MemoryStream())
            {
                s.InterpolationMode = InterpolationMode.HighQualityBicubic;
                s.PixelOffsetMode = PixelOffsetMode.HighQuality;
                s.DrawImage(high, 0, 0, size, size);
                small.Save(ms, ImageFormat.Png);
                return ms.ToArray();
            }
        }
    }

    public static void Main(string[] args)
    {
        int[] sizes = {16, 24, 32, 48, 64, 128, 256};
        bool parent = args.Length > 1 && args[1] == "--parent";
        byte[][] frames = Array.ConvertAll(sizes, size => Draw(size, parent, args.Length > 1 && args[1] == "--lab"));
        using (var output = new BinaryWriter(File.Create(args[0])))
        {
            output.Write((short)0);
            output.Write((short)1);
            output.Write((short)frames.Length);
            int offset = 6 + frames.Length * 16;
            for (int i = 0; i < sizes.Length; i++)
            {
                output.Write((byte)(sizes[i] & 255));
                output.Write((byte)(sizes[i] & 255));
                output.Write((short)0);
                output.Write((short)1);
                output.Write((short)32);
                output.Write(frames[i].Length);
                output.Write(offset);
                offset += frames[i].Length;
            }
            foreach (byte[] frame in frames) output.Write(frame);
        }
    }
}
