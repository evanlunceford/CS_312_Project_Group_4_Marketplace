import { useState } from "react";

export default function SafeListingImage({ src, alt, className = "" }) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div className={`listing-image-fallback ${className}`} role="img" aria-label={alt || "Image unavailable"}>
        No Image
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setHasError(true)}
    />
  );
}