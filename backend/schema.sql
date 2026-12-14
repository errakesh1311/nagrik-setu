-- Run once in your MySQL database (Hostinger: hPanel > Databases > phpMyAdmin)
CREATE TABLE IF NOT EXISTS leads (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  phone CHAR(10) NOT NULL,
  state VARCHAR(40) NOT NULL,
  service VARCHAR(120) NOT NULL,
  lang CHAR(2) NOT NULL DEFAULT 'en',
  page VARCHAR(200) NULL,
  status ENUM('new','contacted','in_progress','done','closed') NOT NULL DEFAULT 'new',
  created_at DATETIME NOT NULL,
  INDEX idx_created (created_at),
  INDEX idx_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
