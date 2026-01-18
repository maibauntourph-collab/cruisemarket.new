/**
 * Responsive Image Utility for WebP + JPG Fallback
 * Automatically handles WebP conversion and fallback for older browsers
 */

interface ResponsiveImageProps {
  jpgSrc: string;
  alt: string;
  className?: string;
  [key: string]: any;
}

/**
 * Convert JPG image path to WebP path
 * Example: "/assets/image.jpg" -> "/assets/image.webp"
 */
export function getWebPPath(jpgPath: string): string {
  if (!jpgPath || typeof jpgPath !== 'string') return jpgPath;
  return jpgPath.replace(/\.jpg$/i, '.webp');
}

/**
 * React component for responsive images with WebP + JPG fallback
 * Uses <picture> tag for browser-native WebP detection and fallback
 */
export function ResponsiveImage({
  jpgSrc,
  alt,
  className = '',
  ...props
}: ResponsiveImageProps) {
  const webpSrc = getWebPPath(jpgSrc);
  
  return (
    <picture>
      <source srcSet={webpSrc} type="image/webp" />
      <img 
        src={jpgSrc} 
        alt={alt} 
        className={className}
        {...props}
      />
    </picture>
  );
}
