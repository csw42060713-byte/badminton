import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;
public class Zoom {
  public static void main(String[] a) throws Exception {
    BufferedImage f = ImageIO.read(new File(a[0]));
    BufferedImage b = ImageIO.read(new File(a[1]));
    BufferedImage z1 = crop(f, 0.30f, 0.15f, 0.70f, 0.385f, 3.0f);
    BufferedImage z2 = crop(b, 0.30f, 0.15f, 0.70f, 0.385f, 3.0f);
    BufferedImage out = new BufferedImage(z1.getWidth()*2+10, z1.getHeight(), BufferedImage.TYPE_INT_ARGB);
    java.awt.Graphics2D g = out.createGraphics();
    g.drawImage(z1,0,0,null); g.drawImage(z2, z1.getWidth()+10, 0, null); g.dispose();
    ImageIO.write(out, "PNG", new File(a[2]));
    System.out.println("saved " + a[2] + " " + out.getWidth() + "x" + out.getHeight());
  }
  static BufferedImage crop(BufferedImage img, float fx0, float fy0, float fx1, float fy1, float zoom) {
    int x0=(int)(img.getWidth()*fx0), y0=(int)(img.getHeight()*fy0);
    int x1=(int)(img.getWidth()*fx1), y1=(int)(img.getHeight()*fy1);
    BufferedImage p = img.getSubimage(x0,y0,Math.max(1,x1-x0),Math.max(1,y1-y0));
    int w=(int)(p.getWidth()*zoom), h=(int)(p.getHeight()*zoom);
    BufferedImage o = new BufferedImage(w,h,BufferedImage.TYPE_INT_ARGB);
    java.awt.Graphics2D g=o.createGraphics();
    g.setRenderingHint(java.awt.RenderingHints.KEY_INTERPOLATION, java.awt.RenderingHints.VALUE_INTERPOLATION_NEAREST_NEIGHBOR);
    g.drawImage(p,0,0,w,h,null); g.dispose(); return o;
  }
}
