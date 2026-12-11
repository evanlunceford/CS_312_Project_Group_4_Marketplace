-- Demo data so a fresh clone has something to browse. Safe to re-run: every insert skips rows that already exist.
-- Both demo accounts sign in with the password: demo-password

INSERT INTO users (user_id, name, email, password_hash)
VALUES
  ('demo_seller', 'Demo Seller', 'demo_seller@example.com',
   'eb07130a40642bbb07c9cb65441eed83:7e398c90536e80744defbd2a116a366db26b5e52b55ef2a4a8cd0b295aaf1fda2f8790a8d9e32afb532d1887a651c065191af9af719dce3341f3192db4cb8250'),
  ('demo_buyer', 'Demo Buyer', 'demo_buyer@example.com',
   'eb07130a40642bbb07c9cb65441eed83:7e398c90536e80744defbd2a116a366db26b5e52b55ef2a4a8cd0b295aaf1fda2f8790a8d9e32afb532d1887a651c065191af9af719dce3341f3192db4cb8250')
ON CONFLICT DO NOTHING;

INSERT INTO user_profiles (user_id, bio)
SELECT seed_profile.user_id, seed_profile.bio
FROM (VALUES
  ('demo_seller', 'Selling things I no longer need before I move out.'),
  ('demo_buyer', 'Looking for cheap furniture and textbooks.')
) AS seed_profile (user_id, bio)
WHERE EXISTS (SELECT 1 FROM users WHERE users.user_id = seed_profile.user_id)
ON CONFLICT DO NOTHING;

INSERT INTO listings (user_id, title, description, price, category, location)
SELECT 'demo_seller', seed_listing.title, seed_listing.description, seed_listing.price, seed_listing.category, seed_listing.location
FROM (VALUES
  ('Mechanical keyboard', 'Brown switches, full size, works perfectly. Comes with the original cable.', 45.00, 'Electronics', 'Campus'),
  ('Intro to Algorithms textbook', 'Third edition, light highlighting in the first four chapters.', 30.00, 'Books', 'Campus'),
  ('Wooden desk', 'Solid wood desk with one drawer. Some scratches on the top.', 60.00, 'Furniture', 'Downtown'),
  ('Acoustic guitar', 'Beginner guitar with a soft case and spare strings.', 85.00, 'Musical Instruments', 'Northside'),
  ('Winter jacket (size M)', 'Warm insulated jacket, worn one season.', 25.00, 'Clothing', 'Downtown'),
  ('Graphing calculator', 'TI-84 Plus, batteries included.', 40.00, 'School Supplies', 'Southside')
) AS seed_listing (title, description, price, category, location)
WHERE EXISTS (SELECT 1 FROM users WHERE users.user_id = 'demo_seller')
  AND NOT EXISTS (
    SELECT 1 FROM listings
    WHERE listings.user_id = 'demo_seller' AND listings.title = seed_listing.title
  );
