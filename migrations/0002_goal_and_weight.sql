-- 0 means no weekly goal. Everyone was given 4 without choosing it, so clear that and let people pick.
UPDATE users SET weekly_goal = 0 WHERE weekly_goal = 4;

CREATE TABLE weights (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  kg REAL NOT NULL,
  PRIMARY KEY (user_id, day)
);
