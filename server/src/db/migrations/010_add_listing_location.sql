ALTER TABLE listings
ADD COLUMN location VARCHAR(100) CHECK (location IS NULL OR char_length(btrim(location)) BETWEEN 1 AND 100);

CREATE INDEX listings_location_lower_index ON listings (lower(location));
