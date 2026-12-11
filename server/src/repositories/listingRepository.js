import { pool } from '../db/pool.js';

// Retrieve listings together with seller rating information
const LISTING_SELECT = `
  SELECT
    l.*,
    u.name AS seller_name,
    COALESCE(ratings.review_count, 0) AS seller_review_count,
    ratings.average_rating AS seller_rating
  FROM listings l
  JOIN users u
    ON l.user_id = u.user_id
  LEFT JOIN (
    SELECT
      r.reviewee_id,
      COUNT(*)::int AS review_count,
      ROUND(AVG(r.rating), 2)::float8 AS average_rating
    FROM reviews r
    JOIN transactions t
      ON r.transaction_id = t.id
    WHERE r.reviewee_id = t.seller_id
    GROUP BY r.reviewee_id
  ) ratings
    ON ratings.reviewee_id = l.user_id
`;

const SORT_COLUMNS = {
  newest: 'l.created_at DESC',
  price_asc: 'l.price ASC, l.created_at DESC',
  price_desc: 'l.price DESC, l.created_at DESC',
};

class ListingRepository {
  async findAll() {
    const result = await pool.query(
      `${LISTING_SELECT}
       ORDER BY l.created_at DESC`
    );

    return result.rows;
  }

  async findById(id) {
    const result = await pool.query(
      `${LISTING_SELECT}
       WHERE l.id = $1`,
      [id]
    );

    return result.rows[0];
  }

  async search({ q, category, location, minPrice, maxPrice, sort } = {}) {
    const conditions = [];
    const params = [];

    if (q) {
      params.push(`%${q}%`);
      conditions.push(`(l.title ILIKE $${params.length} OR l.description ILIKE $${params.length})`);
    }

    if (category && category !== 'all') {
      params.push(category);
      conditions.push(`l.category = $${params.length}`);
    }

    if (location && location !== 'all') {
      params.push(location);
      conditions.push(`lower(l.location) = lower($${params.length})`);
    }

    if (minPrice !== null && minPrice !== undefined && minPrice !== '') {
      params.push(Number(minPrice));
      conditions.push(`l.price >= $${params.length}`);
    }

    if (maxPrice !== null && maxPrice !== undefined && maxPrice !== '') {
      params.push(Number(maxPrice));
      conditions.push(`l.price <= $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderBy = SORT_COLUMNS[sort] || SORT_COLUMNS.newest;

    const result = await pool.query(
      `${LISTING_SELECT}
       ${whereClause}
       ORDER BY ${orderBy}`,
      params
    );

    return result.rows;
  }

  async create({ userId, title, description, price, category, location = null }) {
    const result = await pool.query(
      `INSERT INTO listings (user_id, title, description, price, category, location)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [userId, title, description, price, category, location]
    );
    return result.rows[0];
  }

  // Update an active listing
  // A location of undefined leaves it unchanged; null clears it
  async update(id, { title, description, price, category, location }) {
    const result = await pool.query(
      `UPDATE listings
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           price = COALESCE($3, price),
           category = COALESCE($4, category),
           location = CASE WHEN $5::boolean THEN $6::varchar ELSE location END,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7
         AND status = 'active'
       RETURNING *`,
      [title, description, price, category, location !== undefined, location ?? null, id]
    );

    return result.rows[0];
  }

  // Delete an active listing
  async delete(id) {
    const result = await pool.query(
      `DELETE FROM listings
       WHERE id = $1
         AND status = 'active'
       RETURNING *`,
      [id]
    );

    return result.rows[0];
  }
}

export default new ListingRepository();