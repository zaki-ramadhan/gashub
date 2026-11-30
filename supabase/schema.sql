-- ============================================================================
-- GASHUB DATABASE SCHEMA & OWASP SECURITY ENFORCEMENT (PostgreSQL / Supabase)
-- Seluruh nilai uang menggunakan BIGINT (Rupiah bulat murni, tanpa float/desimal)
-- ============================================================================

-- 0. DAFTAR EMAIL GOOGLE YANG DIIZINKAN (WHITELIST AKSES)
-- Masukkan email Google Ayah/Ibu Anda di sini setelah menjalankan schema
CREATE TABLE IF NOT EXISTS public.email_diizinkan (
  email TEXT PRIMARY KEY CHECK (email = lower(btrim(email))),
  nama TEXT NOT NULL DEFAULT '' CHECK (char_length(nama) <= 60),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Contoh:
-- INSERT INTO public.email_diizinkan (email, nama) VALUES ('email.ortu@gmail.com', 'Ibu');

CREATE OR REPLACE FUNCTION public.is_allowed_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.email_diizinkan
    WHERE lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );
$$;

-- 1. PROFIL & ROLE PENGGUNA
CREATE TABLE IF NOT EXISTS public.profil_pengguna (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama TEXT NOT NULL CHECK (char_length(btrim(nama)) BETWEEN 2 AND 60),
  peran TEXT NOT NULL DEFAULT 'kasir' CHECK (peran IN ('pemilik', 'kasir')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. STATUS INVENTORI TUNGGAL (1 Jenis Tabung Gas - SSOT untuk Row Locking)
CREATE TABLE IF NOT EXISTS public.inventori_gas (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  stok_isi INT NOT NULL DEFAULT 0 CHECK (stok_isi >= 0),
  harga_beli_acuan BIGINT NOT NULL DEFAULT 16000 CHECK (harga_beli_acuan >= 0),
  harga_jual_acuan BIGINT NOT NULL DEFAULT 20000 CHECK (harga_jual_acuan >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.inventori_gas (id, stok_isi, harga_beli_acuan, harga_jual_acuan)
VALUES (1, 0, 16000, 20000)
ON CONFLICT (id) DO NOTHING;

-- 3. DATA PELANGGAN
CREATE TABLE IF NOT EXISTS public.pelanggan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL CHECK (char_length(btrim(nama)) BETWEEN 2 AND 80),
  no_hp TEXT DEFAULT '' CHECK (char_length(no_hp) <= 20),
  catatan TEXT DEFAULT '' CHECK (char_length(catatan) <= 200),
  total_hutang BIGINT NOT NULL DEFAULT 0 CHECK (total_hutang >= 0),
  aktif BOOLEAN NOT NULL DEFAULT true,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. TRANSAKSI STOK (WAJIB APPEND-ONLY — OWASP A01 & A08)
CREATE TABLE IF NOT EXISTS public.transaksi_stok (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  jenis TEXT NOT NULL CHECK (jenis IN ('MASUK', 'KELUAR', 'KOREKSI_TAMBAH', 'KOREKSI_KURANG')),
  jumlah INT NOT NULL CHECK (jumlah > 0),
  stok_setelah INT NOT NULL CHECK (stok_setelah >= 0),
  harga_satuan BIGINT NOT NULL DEFAULT 0 CHECK (harga_satuan >= 0),
  keterangan TEXT NOT NULL DEFAULT '' CHECK (char_length(keterangan) <= 200),
  referensi_id UUID,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. PESANAN / PENJUALAN GAS (TUNAI MAUPUN HUTANG/CICILAN)
CREATE TABLE IF NOT EXISTS public.pesanan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pelanggan_id UUID REFERENCES public.pelanggan(id) ON DELETE RESTRICT,
  nama_pembeli_umum TEXT DEFAULT '' CHECK (char_length(nama_pembeli_umum) <= 80),
  jumlah_tabung INT NOT NULL CHECK (jumlah_tabung > 0),
  harga_modal_satuan BIGINT NOT NULL CHECK (harga_modal_satuan >= 0),
  harga_jual_satuan BIGINT NOT NULL CHECK (harga_jual_satuan >= 0),
  total_tagihan BIGINT NOT NULL CHECK (total_tagihan >= 0),
  total_dibayar BIGINT NOT NULL DEFAULT 0 CHECK (total_dibayar >= 0 AND total_dibayar <= total_tagihan),
  sisa_hutang BIGINT NOT NULL DEFAULT 0 CHECK (sisa_hutang >= 0),
  keuntungan BIGINT NOT NULL DEFAULT 0,
  status_bayar TEXT NOT NULL CHECK (status_bayar IN ('LUNAS', 'CICIL', 'BELUM_BAYAR')),
  catatan TEXT DEFAULT '' CHECK (char_length(catatan) <= 200),
  tanggal_transaksi TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. RIWAYAT PEMBAYARAN / CICILAN HUTANG
CREATE TABLE IF NOT EXISTS public.pembayaran_hutang (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pesanan_id UUID NOT NULL REFERENCES public.pesanan(id) ON DELETE RESTRICT,
  pelanggan_id UUID NOT NULL REFERENCES public.pelanggan(id) ON DELETE RESTRICT,
  nominal_bayar BIGINT NOT NULL CHECK (nominal_bayar > 0),
  sisa_hutang_setelah BIGINT NOT NULL CHECK (sisa_hutang_setelah >= 0),
  catatan TEXT DEFAULT '' CHECK (char_length(catatan) <= 200),
  tanggal_bayar TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. ARUS KAS (UANG MASUK & UANG KELUAR UNTUK SELISIH KAS AKURAT)
CREATE TABLE IF NOT EXISTS public.arus_kas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  arah TEXT NOT NULL CHECK (arah IN ('UANG_MASUK', 'UANG_KELUAR')),
  kategori TEXT NOT NULL CHECK (kategori IN ('JUAL_TUNAI', 'BAYAR_CICILAN', 'BELI_STOK', 'OPERASIONAL', 'PENYESUAIAN')),
  nominal BIGINT NOT NULL CHECK (nominal > 0),
  keterangan TEXT NOT NULL DEFAULT '' CHECK (char_length(keterangan) <= 200),
  referensi_id UUID,
  tanggal TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- OWASP A01 & A08: PAKSA created_by DARI auth.uid() & KUNCI APPEND-ONLY
-- ============================================================================

CREATE OR REPLACE FUNCTION public.enforce_created_by_auth_uid()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sesi login tidak valid.';
  END IF;
  NEW.created_by := auth.uid();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_pelanggan_created_by BEFORE INSERT ON public.pelanggan
  FOR EACH ROW EXECUTE FUNCTION public.enforce_created_by_auth_uid();

CREATE TRIGGER trg_transaksi_stok_created_by BEFORE INSERT ON public.transaksi_stok
  FOR EACH ROW EXECUTE FUNCTION public.enforce_created_by_auth_uid();

CREATE TRIGGER trg_pesanan_created_by BEFORE INSERT ON public.pesanan
  FOR EACH ROW EXECUTE FUNCTION public.enforce_created_by_auth_uid();

CREATE TRIGGER trg_pembayaran_created_by BEFORE INSERT ON public.pembayaran_hutang
  FOR EACH ROW EXECUTE FUNCTION public.enforce_created_by_auth_uid();

CREATE TRIGGER trg_arus_kas_created_by BEFORE INSERT ON public.arus_kas
  FOR EACH ROW EXECUTE FUNCTION public.enforce_created_by_auth_uid();

-- Blokir keras UPDATE & DELETE pada transaksi_stok (Append-Only Audit Trail)
CREATE OR REPLACE FUNCTION public.prevent_transaksi_stok_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Riwayat stok bersifat permanen. Gunakan fitur Penyesuaian Stok untuk koreksi.';
END;
$$;

CREATE TRIGGER trg_transaksi_stok_append_only
  BEFORE UPDATE OR DELETE ON public.transaksi_stok
  FOR EACH ROW EXECUTE FUNCTION public.prevent_transaksi_stok_mutation();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.email_diizinkan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profil_pengguna ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventori_gas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pelanggan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaksi_stok ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pesanan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pembayaran_hutang ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.arus_kas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cek email sendiri di whitelist" ON public.email_diizinkan
  FOR SELECT TO authenticated
  USING (lower(email) = lower(COALESCE(auth.jwt() ->> 'email', '')));

CREATE POLICY "Baca data untuk pengguna terdaftar" ON public.profil_pengguna FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Baca inventori untuk pengguna terdaftar" ON public.inventori_gas FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Baca pelanggan untuk pengguna terdaftar" ON public.pelanggan FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Tambah pelanggan untuk pengguna terdaftar" ON public.pelanggan FOR INSERT TO authenticated WITH CHECK (public.is_allowed_user());
CREATE POLICY "Ubah pelanggan untuk pengguna terdaftar" ON public.pelanggan FOR UPDATE TO authenticated USING (public.is_allowed_user());

-- transaksi_stok: HANYA SELECT & INSERT (Tanpa UPDATE / DELETE policy untuk kasir maupun reguler)
CREATE POLICY "Baca riwayat stok" ON public.transaksi_stok FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Tambah riwayat stok" ON public.transaksi_stok FOR INSERT TO authenticated WITH CHECK (public.is_allowed_user());

CREATE POLICY "Baca pesanan" ON public.pesanan FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Baca pembayaran hutang" ON public.pembayaran_hutang FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Baca arus kas" ON public.arus_kas FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Tambah arus kas operasional" ON public.arus_kas FOR INSERT TO authenticated WITH CHECK (public.is_allowed_user() AND arah = 'UANG_KELUAR' AND kategori = 'OPERASIONAL');

-- ============================================================================
-- OWASP A03 & A04: ATOMIC RPC DENGAN ROW-LEVEL LOCKING (FOR UPDATE)
-- Mencegah stok minus saat request bersamaan & tanpa string concatenation
-- ============================================================================

-- A. RPC Catat Gas Masuk (Beli Stok Tabung Isi)
CREATE OR REPLACE FUNCTION public.rpc_catat_gas_masuk(
  p_jumlah INT,
  p_harga_beli_satuan BIGINT,
  p_harga_jual_baru BIGINT DEFAULT NULL,
  p_keterangan TEXT DEFAULT 'Belanja stok gas'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stok_lama INT;
  v_stok_baru INT;
  v_total_belanja BIGINT;
  v_transaksi_id UUID;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_allowed_user() THEN
    RAISE EXCEPTION 'Akun Google ini tidak terdaftar sebagai pengelola GasHub.';
  END IF;
  IF p_jumlah <= 0 THEN
    RAISE EXCEPTION 'Jumlah tabung harus lebih dari 0.';
  END IF;
  IF p_harga_beli_satuan < 0 THEN
    RAISE EXCEPTION 'Harga beli tidak boleh kurang dari 0.';
  END IF;

  -- Kunci baris inventori (FOR UPDATE)
  SELECT stok_isi INTO v_stok_lama
  FROM public.inventori_gas
  WHERE id = 1
  FOR UPDATE;

  v_stok_baru := v_stok_lama + p_jumlah;
  v_total_belanja := p_jumlah::BIGINT * p_harga_beli_satuan;

  UPDATE public.inventori_gas
  SET stok_isi = v_stok_baru,
      harga_beli_acuan = p_harga_beli_satuan,
      harga_jual_acuan = COALESCE(p_harga_jual_baru, harga_jual_acuan),
      updated_at = now()
  WHERE id = 1;

  INSERT INTO public.transaksi_stok (jenis, jumlah, stok_setelah, harga_satuan, keterangan)
  VALUES ('MASUK', p_jumlah, v_stok_baru, p_harga_beli_satuan, COALESCE(NULLIF(btrim(p_keterangan), ''), 'Gas masuk'))
  RETURNING id INTO v_transaksi_id;

  IF v_total_belanja > 0 THEN
    INSERT INTO public.arus_kas (arah, kategori, nominal, keterangan, referensi_id)
    VALUES ('UANG_KELUAR', 'BELI_STOK', v_total_belanja, format('Beli %s tabung gas', p_jumlah), v_transaksi_id);
  END IF;

  RETURN jsonb_build_object('stok_terbaru', v_stok_baru, 'total_keluar', v_total_belanja);
END;
$$;

-- B. RPC Catat Gas Keluar / Penjualan (Lunas atau Hutang/Cicil)
CREATE OR REPLACE FUNCTION public.rpc_catat_penjualan_gas(
  p_jumlah INT,
  p_harga_jual_satuan BIGINT,
  p_nominal_dibayar BIGINT,
  p_pelanggan_id UUID DEFAULT NULL,
  p_nama_pembeli_umum TEXT DEFAULT '',
  p_catatan TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stok_lama INT;
  v_harga_modal BIGINT;
  v_stok_baru INT;
  v_total_tagihan BIGINT;
  v_sisa_hutang BIGINT;
  v_keuntungan BIGINT;
  v_status TEXT;
  v_pesanan_id UUID;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_allowed_user() THEN
    RAISE EXCEPTION 'Akun Google ini tidak terdaftar sebagai pengelola GasHub.';
  END IF;
  IF p_jumlah <= 0 THEN
    RAISE EXCEPTION 'Jumlah tabung harus lebih dari 0.';
  END IF;
  IF p_harga_jual_satuan <= 0 THEN
    RAISE EXCEPTION 'Harga jual harus lebih dari 0.';
  END IF;

  -- Kunci baris inventori (FOR UPDATE) agar stok tidak pernah minus
  SELECT stok_isi, harga_beli_acuan INTO v_stok_lama, v_harga_modal
  FROM public.inventori_gas
  WHERE id = 1
  FOR UPDATE;

  IF v_stok_lama < p_jumlah THEN
    RAISE EXCEPTION 'Stok gas tidak cukup. Sisa stok saat ini: % tabung.', v_stok_lama;
  END IF;

  v_total_tagihan := p_jumlah::BIGINT * p_harga_jual_satuan;

  IF p_nominal_dibayar < 0 OR p_nominal_dibayar > v_total_tagihan THEN
    RAISE EXCEPTION 'Nominal bayar tidak boleh melebihi total tagihan.';
  END IF;

  v_sisa_hutang := v_total_tagihan - p_nominal_dibayar;

  IF v_sisa_hutang > 0 AND p_pelanggan_id IS NULL THEN
    RAISE EXCEPTION 'Pilih nama pelanggan jika pembayaran belum lunas.';
  END IF;

  IF v_sisa_hutang = 0 THEN
    v_status := 'LUNAS';
  ELSIF p_nominal_dibayar > 0 THEN
    v_status := 'CICIL';
  ELSE
    v_status := 'BELUM_BAYAR';
  END IF;

  v_stok_baru := v_stok_lama - p_jumlah;
  v_keuntungan := (p_harga_jual_satuan - v_harga_modal) * p_jumlah::BIGINT;

  UPDATE public.inventori_gas
  SET stok_isi = v_stok_baru, updated_at = now()
  WHERE id = 1;

  INSERT INTO public.pesanan (
    pelanggan_id, nama_pembeli_umum, jumlah_tabung,
    harga_modal_satuan, harga_jual_satuan, total_tagihan,
    total_dibayar, sisa_hutang, keuntungan, status_bayar, catatan
  )
  VALUES (
    p_pelanggan_id, btrim(COALESCE(p_nama_pembeli_umum, '')), p_jumlah,
    v_harga_modal, p_harga_jual_satuan, v_total_tagihan,
    p_nominal_dibayar, v_sisa_hutang, v_keuntungan, v_status, btrim(COALESCE(p_catatan, ''))
  )
  RETURNING id INTO v_pesanan_id;

  INSERT INTO public.transaksi_stok (jenis, jumlah, stok_setelah, harga_satuan, keterangan, referensi_id)
  VALUES ('KELUAR', p_jumlah, v_stok_baru, p_harga_jual_satuan, 'Penjualan gas', v_pesanan_id);

  IF v_sisa_hutang > 0 THEN
    UPDATE public.pelanggan
    SET total_hutang = total_hutang + v_sisa_hutang, updated_at = now()
    WHERE id = p_pelanggan_id;
  END IF;

  IF p_nominal_dibayar > 0 THEN
    INSERT INTO public.arus_kas (arah, kategori, nominal, keterangan, referensi_id)
    VALUES ('UANG_MASUK', 'JUAL_TUNAI', p_nominal_dibayar, format('Penjualan %s tabung gas', p_jumlah), v_pesanan_id);
  END IF;

  RETURN jsonb_build_object(
    'pesanan_id', v_pesanan_id,
    'stok_terbaru', v_stok_baru,
    'sisa_hutang', v_sisa_hutang,
    'status_bayar', v_status
  );
END;
$$;

-- C. RPC Catat Pembayaran Cicilan / Pelunasan Hutang
CREATE OR REPLACE FUNCTION public.rpc_bayar_hutang(
  p_pesanan_id UUID,
  p_nominal_bayar BIGINT,
  p_catatan TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pelanggan_id UUID;
  v_sisa_lama BIGINT;
  v_dibayar_lama BIGINT;
  v_sisa_baru BIGINT;
  v_status_baru TEXT;
  v_bayar_id UUID;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_allowed_user() THEN
    RAISE EXCEPTION 'Akun Google ini tidak terdaftar sebagai pengelola GasHub.';
  END IF;
  IF p_nominal_bayar <= 0 THEN
    RAISE EXCEPTION 'Nominal pembayaran harus lebih dari 0.';
  END IF;

  -- Kunci baris pesanan (FOR UPDATE)
  SELECT pelanggan_id, sisa_hutang, total_dibayar
  INTO v_pelanggan_id, v_sisa_lama, v_dibayar_lama
  FROM public.pesanan
  WHERE id = p_pesanan_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data pesanan tidak ditemukan.';
  END IF;
  IF v_sisa_lama = 0 THEN
    RAISE EXCEPTION 'Pesanan ini sudah lunas.';
  END IF;
  IF p_nominal_bayar > v_sisa_lama THEN
    RAISE EXCEPTION 'Nominal bayar melebihi sisa hutang.';
  END IF;

  v_sisa_baru := v_sisa_lama - p_nominal_bayar;
  v_status_baru := CASE WHEN v_sisa_baru = 0 THEN 'LUNAS' ELSE 'CICIL' END;

  UPDATE public.pesanan
  SET total_dibayar = v_dibayar_lama + p_nominal_bayar,
      sisa_hutang = v_sisa_baru,
      status_bayar = v_status_baru
  WHERE id = p_pesanan_id;

  UPDATE public.pelanggan
  SET total_hutang = GREATEST(0, total_hutang - p_nominal_bayar),
      updated_at = now()
  WHERE id = v_pelanggan_id;

  INSERT INTO public.pembayaran_hutang (pesanan_id, pelanggan_id, nominal_bayar, sisa_hutang_setelah, catatan)
  VALUES (p_pesanan_id, v_pelanggan_id, p_nominal_bayar, v_sisa_baru, btrim(COALESCE(p_catatan, '')))
  RETURNING id INTO v_bayar_id;

  INSERT INTO public.arus_kas (arah, kategori, nominal, keterangan, referensi_id)
  VALUES ('UANG_MASUK', 'BAYAR_CICILAN', p_nominal_bayar, 'Bayar hutang gas', v_bayar_id);

  RETURN jsonb_build_object('sisa_hutang', v_sisa_baru, 'status_bayar', v_status_baru);
END;
$$;

-- D. RPC Koreksi Stok (Penyesuaian Tanpa Mengubah/Menghapus Riwayat Lama)
CREATE OR REPLACE FUNCTION public.rpc_koreksi_stok(
  p_jenis TEXT,
  p_jumlah INT,
  p_keterangan TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stok_lama INT;
  v_stok_baru INT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_allowed_user() THEN
    RAISE EXCEPTION 'Akun Google ini tidak terdaftar sebagai pengelola GasHub.';
  END IF;
  IF p_jenis NOT IN ('KOREKSI_TAMBAH', 'KOREKSI_KURANG') THEN
    RAISE EXCEPTION 'Jenis koreksi tidak valid.';
  END IF;
  IF p_jumlah <= 0 THEN
    RAISE EXCEPTION 'Jumlah koreksi harus lebih dari 0.';
  END IF;
  IF char_length(btrim(COALESCE(p_keterangan, ''))) < 3 THEN
    RAISE EXCEPTION 'Alasan koreksi wajib diisi.';
  END IF;

  SELECT stok_isi INTO v_stok_lama
  FROM public.inventori_gas
  WHERE id = 1
  FOR UPDATE;

  IF p_jenis = 'KOREKSI_KURANG' AND v_stok_lama < p_jumlah THEN
    RAISE EXCEPTION 'Jumlah pengurangan melebihi sisa stok saat ini.';
  END IF;

  v_stok_baru := CASE
    WHEN p_jenis = 'KOREKSI_TAMBAH' THEN v_stok_lama + p_jumlah
    ELSE v_stok_lama - p_jumlah
  END;

  UPDATE public.inventori_gas SET stok_isi = v_stok_baru, updated_at = now() WHERE id = 1;

  INSERT INTO public.transaksi_stok (jenis, jumlah, stok_setelah, harga_satuan, keterangan)
  VALUES (p_jenis, p_jumlah, v_stok_baru, 0, btrim(p_keterangan));

  RETURN jsonb_build_object('stok_terbaru', v_stok_baru);
END;
$$;

-- Aktifkan publikasi Realtime untuk sinkronisasi instan antar perangkat
ALTER PUBLICATION supabase_realtime ADD TABLE
  public.inventori_gas,
  public.pelanggan,
  public.transaksi_stok,
  public.pesanan,
  public.pembayaran_hutang,
  public.arus_kas;
