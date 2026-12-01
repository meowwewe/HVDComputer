ALTER TABLE don_hang ADD COLUMN phi_dich_vu INTEGER NOT NULL DEFAULT 0 CHECK(phi_dich_vu >= 0);
