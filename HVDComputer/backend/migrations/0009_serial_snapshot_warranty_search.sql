ALTER TABLE chi_tiet_don_hang
ADD COLUMN so_seri_luc_ban TEXT;

UPDATE chi_tiet_don_hang
SET so_seri_luc_ban = (
  SELECT l.so_seri
  FROM linh_kien l
  WHERE l.id = chi_tiet_don_hang.linh_kien_id
)
WHERE linh_kien_id IS NOT NULL AND so_seri_luc_ban IS NULL;

ALTER TABLE chi_tiet_don_hang
ADD COLUMN da_chup_snapshot_so_seri INTEGER NOT NULL DEFAULT 0
CHECK(da_chup_snapshot_so_seri IN (0,1));

UPDATE chi_tiet_don_hang
SET da_chup_snapshot_so_seri=1
WHERE linh_kien_id IS NOT NULL;

ALTER TABLE bao_hanh
ADD COLUMN bao_hanh_thang_luc_ban INTEGER NOT NULL DEFAULT 0
CHECK(bao_hanh_thang_luc_ban >= 0);

UPDATE bao_hanh
SET bao_hanh_thang_luc_ban = (
  SELECT c.bao_hanh_thang
  FROM chi_tiet_don_hang c
  WHERE c.don_hang_id=bao_hanh.don_hang_id
    AND c.san_pham_id=bao_hanh.san_pham_id
    AND (
      (bao_hanh.linh_kien_id IS NOT NULL AND c.linh_kien_id=bao_hanh.linh_kien_id)
      OR (bao_hanh.linh_kien_id IS NULL AND c.linh_kien_id IS NULL)
    )
  LIMIT 1
)
WHERE (
  SELECT COUNT(*)
  FROM chi_tiet_don_hang c
  WHERE c.don_hang_id=bao_hanh.don_hang_id
    AND c.san_pham_id=bao_hanh.san_pham_id
    AND (
      (bao_hanh.linh_kien_id IS NOT NULL AND c.linh_kien_id=bao_hanh.linh_kien_id)
      OR (bao_hanh.linh_kien_id IS NULL AND c.linh_kien_id IS NULL)
    )
)=1;

CREATE INDEX idx_bao_hanh_don_hang ON bao_hanh(don_hang_id);
CREATE INDEX idx_bao_hanh_linh_kien ON bao_hanh(linh_kien_id);
CREATE INDEX idx_bao_hanh_khach_hang ON bao_hanh(khach_hang_id);

CREATE INDEX idx_chi_tiet_don_hang_linh_kien
ON chi_tiet_don_hang(linh_kien_id);

ALTER TABLE khach_hang
ADD COLUMN ho_ten_tim_kiem TEXT NOT NULL DEFAULT '';

WITH RECURSIVE
mapping(step, source, target) AS (
  VALUES
  (1,char(192),char(97)),
  (2,char(193),char(97)),
  (3,char(194),char(97)),
  (4,char(195),char(97)),
  (5,char(196),char(97)),
  (6,char(197),char(97)),
  (7,char(199),char(99)),
  (8,char(200),char(101)),
  (9,char(201),char(101)),
  (10,char(202),char(101)),
  (11,char(203),char(101)),
  (12,char(204),char(105)),
  (13,char(205),char(105)),
  (14,char(206),char(105)),
  (15,char(207),char(105)),
  (16,char(209),char(110)),
  (17,char(210),char(111)),
  (18,char(211),char(111)),
  (19,char(212),char(111)),
  (20,char(213),char(111)),
  (21,char(214),char(111)),
  (22,char(217),char(117)),
  (23,char(218),char(117)),
  (24,char(219),char(117)),
  (25,char(220),char(117)),
  (26,char(221),char(121)),
  (27,char(224),char(97)),
  (28,char(225),char(97)),
  (29,char(226),char(97)),
  (30,char(227),char(97)),
  (31,char(228),char(97)),
  (32,char(229),char(97)),
  (33,char(231),char(99)),
  (34,char(232),char(101)),
  (35,char(233),char(101)),
  (36,char(234),char(101)),
  (37,char(235),char(101)),
  (38,char(236),char(105)),
  (39,char(237),char(105)),
  (40,char(238),char(105)),
  (41,char(239),char(105)),
  (42,char(241),char(110)),
  (43,char(242),char(111)),
  (44,char(243),char(111)),
  (45,char(244),char(111)),
  (46,char(245),char(111)),
  (47,char(246),char(111)),
  (48,char(249),char(117)),
  (49,char(250),char(117)),
  (50,char(251),char(117)),
  (51,char(252),char(117)),
  (52,char(253),char(121)),
  (53,char(255),char(121)),
  (54,char(258),char(97)),
  (55,char(259),char(97)),
  (56,char(296),char(105)),
  (57,char(297),char(105)),
  (58,char(360),char(117)),
  (59,char(361),char(117)),
  (60,char(416),char(111)),
  (61,char(417),char(111)),
  (62,char(431),char(117)),
  (63,char(432),char(117)),
  (64,char(7840),char(97)),
  (65,char(7841),char(97)),
  (66,char(7842),char(97)),
  (67,char(7843),char(97)),
  (68,char(7844),char(97)),
  (69,char(7845),char(97)),
  (70,char(7846),char(97)),
  (71,char(7847),char(97)),
  (72,char(7848),char(97)),
  (73,char(7849),char(97)),
  (74,char(7850),char(97)),
  (75,char(7851),char(97)),
  (76,char(7852),char(97)),
  (77,char(7853),char(97)),
  (78,char(7854),char(97)),
  (79,char(7855),char(97)),
  (80,char(7856),char(97)),
  (81,char(7857),char(97)),
  (82,char(7858),char(97)),
  (83,char(7859),char(97)),
  (84,char(7860),char(97)),
  (85,char(7861),char(97)),
  (86,char(7862),char(97)),
  (87,char(7863),char(97)),
  (88,char(7864),char(101)),
  (89,char(7865),char(101)),
  (90,char(7866),char(101)),
  (91,char(7867),char(101)),
  (92,char(7868),char(101)),
  (93,char(7869),char(101)),
  (94,char(7870),char(101)),
  (95,char(7871),char(101)),
  (96,char(7872),char(101)),
  (97,char(7873),char(101)),
  (98,char(7874),char(101)),
  (99,char(7875),char(101)),
  (100,char(7876),char(101)),
  (101,char(7877),char(101)),
  (102,char(7878),char(101)),
  (103,char(7879),char(101)),
  (104,char(7880),char(105)),
  (105,char(7881),char(105)),
  (106,char(7882),char(105)),
  (107,char(7883),char(105)),
  (108,char(7884),char(111)),
  (109,char(7885),char(111)),
  (110,char(7886),char(111)),
  (111,char(7887),char(111)),
  (112,char(7888),char(111)),
  (113,char(7889),char(111)),
  (114,char(7890),char(111)),
  (115,char(7891),char(111)),
  (116,char(7892),char(111)),
  (117,char(7893),char(111)),
  (118,char(7894),char(111)),
  (119,char(7895),char(111)),
  (120,char(7896),char(111)),
  (121,char(7897),char(111)),
  (122,char(7898),char(111)),
  (123,char(7899),char(111)),
  (124,char(7900),char(111)),
  (125,char(7901),char(111)),
  (126,char(7902),char(111)),
  (127,char(7903),char(111)),
  (128,char(7904),char(111)),
  (129,char(7905),char(111)),
  (130,char(7906),char(111)),
  (131,char(7907),char(111)),
  (132,char(7908),char(117)),
  (133,char(7909),char(117)),
  (134,char(7910),char(117)),
  (135,char(7911),char(117)),
  (136,char(7912),char(117)),
  (137,char(7913),char(117)),
  (138,char(7914),char(117)),
  (139,char(7915),char(117)),
  (140,char(7916),char(117)),
  (141,char(7917),char(117)),
  (142,char(7918),char(117)),
  (143,char(7919),char(117)),
  (144,char(7920),char(117)),
  (145,char(7921),char(117)),
  (146,char(7922),char(121)),
  (147,char(7923),char(121)),
  (148,char(7924),char(121)),
  (149,char(7925),char(121)),
  (150,char(7926),char(121)),
  (151,char(7927),char(121)),
  (152,char(7928),char(121)),
  (153,char(7929),char(121)),
  (154,char(272),char(100)),
  (155,char(273),char(100))
),
folded(id, step, value) AS (
  SELECT id,0,ho_ten FROM khach_hang
  UNION ALL
  SELECT folded.id,mapping.step,replace(folded.value,mapping.source,mapping.target)
  FROM folded JOIN mapping ON mapping.step=folded.step+1
),
normalized(id,value) AS (
  SELECT id,
    lower(trim(
      replace(replace(replace(replace(replace(replace(replace(replace(value,
        char(768),''),char(769),''),char(771),''),char(777),''),
        char(803),''),char(774),''),char(770),''),char(795),'')
    ))
  FROM folded WHERE step=155
)
UPDATE khach_hang
SET ho_ten_tim_kiem = replace(replace(replace(replace(
  (SELECT value FROM normalized WHERE normalized.id=khach_hang.id),
  '  ',' '),'  ',' '),'  ',' '),'  ',' ');

CREATE VIRTUAL TABLE khach_hang_ten_fts USING fts5(
  ho_ten_tim_kiem,
  content='khach_hang',
  content_rowid='id',
  tokenize='unicode61'
);

INSERT INTO khach_hang_ten_fts(khach_hang_ten_fts) VALUES('rebuild');

CREATE TRIGGER khach_hang_ten_fts_ai AFTER INSERT ON khach_hang BEGIN
  INSERT INTO khach_hang_ten_fts(rowid,ho_ten_tim_kiem)
  VALUES(new.id,new.ho_ten_tim_kiem);
END;

CREATE TRIGGER khach_hang_ten_fts_au AFTER UPDATE OF ho_ten_tim_kiem ON khach_hang BEGIN
  INSERT INTO khach_hang_ten_fts(khach_hang_ten_fts,rowid,ho_ten_tim_kiem)
  VALUES('delete',old.id,old.ho_ten_tim_kiem);
  INSERT INTO khach_hang_ten_fts(rowid,ho_ten_tim_kiem)
  VALUES(new.id,new.ho_ten_tim_kiem);
END;

CREATE TRIGGER khach_hang_ten_fts_ad AFTER DELETE ON khach_hang BEGIN
  INSERT INTO khach_hang_ten_fts(khach_hang_ten_fts,rowid,ho_ten_tim_kiem)
  VALUES('delete',old.id,old.ho_ten_tim_kiem);
END;
