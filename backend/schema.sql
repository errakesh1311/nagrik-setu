-- For reference only: the API creates this table (and adds missing columns) automatically on start.
CREATE TABLE IF NOT EXISTS leads (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  phone CHAR(10) NOT NULL,
  state VARCHAR(40) NOT NULL,
  service VARCHAR(120) NOT NULL,
  lang CHAR(2) NOT NULL DEFAULT 'en',
  page VARCHAR(200) NULL,
  details VARCHAR(1000) NULL,
  notes VARCHAR(1000) NULL,
  status ENUM('new','contacted','in_progress','done','closed') NOT NULL DEFAULT 'new',
  created_at DATETIME NOT NULL,          -- UTC
  updated_at DATETIME NULL,              -- UTC
  INDEX idx_created (created_at),
  INDEX idx_phone (phone),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
