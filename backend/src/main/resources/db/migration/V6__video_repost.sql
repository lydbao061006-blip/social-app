-- Dang lai video: bai dang (posts) tro toi video goc
ALTER TABLE posts ADD COLUMN repost_video_id BIGINT;
CREATE INDEX idx_posts_repost_video ON posts (repost_video_id);
