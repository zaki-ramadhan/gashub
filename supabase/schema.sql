-- ============================================================================
-- GASHUB DATABASE SCHEMA & OWASP SECURITY ENFORCEMENT (PostgreSQL / Supabase)
-- All monetary values use BIGINT (whole Rupiah, zero floating-point drift)
-- ============================================================================

-- Clean up legacy Indonesian table/function names if previously executed
DROP FUNCTION IF EXISTS public.rpc_catat_gas_masuk CASCADE;
DROP FUNCTION IF EXISTS public.rpc_catat_penjualan_gas CASCADE;
DROP FUNCTION IF EXISTS public.rpc_bayar_hutang CASCADE;
DROP FUNCTION IF EXISTS public.rpc_koreksi_stok CASCADE;
DROP TABLE IF EXISTS public.arus_kas CASCADE;
DROP TABLE IF EXISTS public.pembayaran_hutang CASCADE;
DROP TABLE IF EXISTS public.pesanan CASCADE;
DROP TABLE IF EXISTS public.transaksi_stok CASCADE;
DROP TABLE IF EXISTS public.pelanggan CASCADE;
DROP TABLE IF EXISTS public.inventori_gas CASCADE;
DROP TABLE IF EXISTS public.profil_pengguna CASCADE;
DROP TABLE IF EXISTS public.email_diizinkan CASCADE;

-- 0. ALLOWED GOOGLE EMAILS (ACCESS WHITELIST)
CREATE TABLE IF NOT EXISTS public.allowed_emails (
  email TEXT PRIMARY KEY CHECK (email = lower(btrim(email))),
  name TEXT NOT NULL DEFAULT '' CHECK (char_length(name) <= 60),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_allowed_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.allowed_emails
    WHERE lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );
$$;

-- 1. USER PROFILES & ROLES
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 60),
  role TEXT NOT NULL DEFAULT 'cashier' CHECK (role IN ('owner', 'cashier')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. SINGLE GAS INVENTORY STATE (SSOT for Row-Level Locking)
CREATE TABLE IF NOT EXISTS public.gas_inventory (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  filled_stock INT NOT NULL DEFAULT 0 CHECK (filled_stock >= 0),
  reference_buy_price BIGINT NOT NULL DEFAULT 16000 CHECK (reference_buy_price >= 0),
  reference_sell_price BIGINT NOT NULL DEFAULT 20000 CHECK (reference_sell_price >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.gas_inventory (id, filled_stock, reference_buy_price, reference_sell_price)
VALUES (1, 0, 16000, 20000)
ON CONFLICT (id) DO NOTHING;

-- 3. CUSTOMERS
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 80),
  phone TEXT DEFAULT '' CHECK (char_length(phone) <= 20),
  notes TEXT DEFAULT '' CHECK (char_length(notes) <= 200),
  total_debt BIGINT NOT NULL DEFAULT 0 CHECK (total_debt >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. STOCK TRANSACTIONS (STRICTLY APPEND-ONLY — OWASP A01 & A08)
CREATE TABLE IF NOT EXISTS public.stock_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('IN', 'OUT', 'ADJUST_ADD', 'ADJUST_SUB')),
  quantity INT NOT NULL CHECK (quantity > 0),
  stock_after INT NOT NULL CHECK (stock_after >= 0),
  unit_price BIGINT NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 200),
  reference_id UUID,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. ORDERS / GAS SALES (PAID, PARTIAL, OR UNPAID)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES public.customers(id) ON DELETE RESTRICT,
  walk_in_name TEXT DEFAULT '' CHECK (char_length(walk_in_name) <= 80),
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_cost BIGINT NOT NULL CHECK (unit_cost >= 0),
  unit_price BIGINT NOT NULL CHECK (unit_price >= 0),
  total_amount BIGINT NOT NULL CHECK (total_amount >= 0),
  amount_paid BIGINT NOT NULL DEFAULT 0 CHECK (amount_paid >= 0 AND amount_paid <= total_amount),
  remaining_debt BIGINT NOT NULL DEFAULT 0 CHECK (remaining_debt >= 0),
  profit BIGINT NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL CHECK (payment_status IN ('PAID', 'PARTIAL', 'UNPAID', 'VOID')),
  notes TEXT DEFAULT '' CHECK (char_length(notes) <= 200),
  transaction_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. DEBT PAYMENTS / INSTALLMENTS
CREATE TABLE IF NOT EXISTS public.debt_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  amount_paid BIGINT NOT NULL CHECK (amount_paid > 0),
  remaining_debt_after BIGINT NOT NULL CHECK (remaining_debt_after >= 0),
  notes TEXT DEFAULT '' CHECK (char_length(notes) <= 200),
  payment_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. CASHFLOW ENTRIES (CASH IN & CASH OUT FOR NET CASH DIFFERENCE)
CREATE TABLE IF NOT EXISTS public.cashflow_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  direction TEXT NOT NULL CHECK (direction IN ('CASH_IN', 'CASH_OUT')),
  category TEXT NOT NULL CHECK (category IN ('CASH_SALE', 'DEBT_PAYMENT', 'STOCK_PURCHASE', 'OPERATIONAL', 'ADJUSTMENT')),
  amount BIGINT NOT NULL CHECK (amount > 0),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 200),
  reference_id UUID,
  entry_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- OWASP A01 & A08: ENFORCE created_by FROM auth.uid() & APPEND-ONLY LEDGER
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

CREATE TRIGGER trg_customers_created_by BEFORE INSERT ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.enforce_created_by_auth_uid();

CREATE TRIGGER trg_stock_tx_created_by BEFORE INSERT ON public.stock_transactions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_created_by_auth_uid();

CREATE TRIGGER trg_orders_created_by BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.enforce_created_by_auth_uid();

CREATE TRIGGER trg_debt_payments_created_by BEFORE INSERT ON public.debt_payments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_created_by_auth_uid();

CREATE TRIGGER trg_cashflow_created_by BEFORE INSERT ON public.cashflow_entries
  FOR EACH ROW EXECUTE FUNCTION public.enforce_created_by_auth_uid();

CREATE OR REPLACE FUNCTION public.prevent_stock_transactions_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Riwayat stok bersifat permanen. Gunakan fitur Penyesuaian Stok untuk koreksi.';
END;
$$;

CREATE TRIGGER trg_stock_transactions_append_only
  BEFORE UPDATE OR DELETE ON public.stock_transactions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_stock_transactions_mutation();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.allowed_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gas_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debt_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cashflow_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Check own email in whitelist" ON public.allowed_emails
  FOR SELECT TO authenticated
  USING (lower(email) = lower(COALESCE(auth.jwt() ->> 'email', '')));

CREATE POLICY "Read profiles for allowed users" ON public.user_profiles FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Read inventory for allowed users" ON public.gas_inventory FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Read customers for allowed users" ON public.customers FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Insert customers for allowed users" ON public.customers FOR INSERT TO authenticated WITH CHECK (public.is_allowed_user());
CREATE POLICY "Update customers for allowed users" ON public.customers FOR UPDATE TO authenticated USING (public.is_allowed_user());

-- stock_transactions: SELECT & INSERT ONLY (No UPDATE / DELETE policies)
CREATE POLICY "Read stock transactions" ON public.stock_transactions FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Insert stock transactions" ON public.stock_transactions FOR INSERT TO authenticated WITH CHECK (public.is_allowed_user());

CREATE POLICY "Read orders" ON public.orders FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Read debt payments" ON public.debt_payments FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Read cashflow entries" ON public.cashflow_entries FOR SELECT TO authenticated USING (public.is_allowed_user());
CREATE POLICY "Insert operational cash out" ON public.cashflow_entries
  FOR INSERT TO authenticated
  WITH CHECK (public.is_allowed_user() AND direction = 'CASH_OUT' AND category = 'OPERATIONAL');
CREATE POLICY "Delete operational cash out" ON public.cashflow_entries
  FOR DELETE TO authenticated
  USING (public.is_allowed_user() AND direction = 'CASH_OUT' AND category = 'OPERATIONAL');

-- ============================================================================
-- OWASP A03 & A04: ATOMIC RPCs WITH ROW-LEVEL LOCKING (FOR UPDATE)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.rpc_record_gas_in(
  p_quantity INT,
  p_unit_buy_price BIGINT,
  p_new_sell_price BIGINT DEFAULT NULL,
  p_notes TEXT DEFAULT 'Gas masuk',
  p_entry_date TIMESTAMPTZ DEFAULT now()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_stock INT;
  v_new_stock INT;
  v_total_cost BIGINT;
  v_tx_id UUID;
  v_effective_date TIMESTAMPTZ := COALESCE(p_entry_date, now());
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_allowed_user() THEN
    RAISE EXCEPTION 'Akun Google ini tidak terdaftar sebagai pengelola GasHub.';
  END IF;
  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'Jumlah tabung harus lebih dari 0.';
  END IF;
  IF p_unit_buy_price < 0 THEN
    RAISE EXCEPTION 'Harga beli tidak boleh kurang dari 0.';
  END IF;

  SELECT filled_stock INTO v_old_stock
  FROM public.gas_inventory
  WHERE id = 1
  FOR UPDATE;

  v_new_stock := v_old_stock + p_quantity;
  v_total_cost := p_quantity::BIGINT * p_unit_buy_price;

  UPDATE public.gas_inventory
  SET filled_stock = v_new_stock,
      reference_buy_price = p_unit_buy_price,
      reference_sell_price = COALESCE(p_new_sell_price, reference_sell_price),
      updated_at = now()
  WHERE id = 1;

  INSERT INTO public.stock_transactions (type, quantity, stock_after, unit_price, notes, created_at)
  VALUES ('IN', p_quantity, v_new_stock, p_unit_buy_price, COALESCE(NULLIF(btrim(p_notes), ''), 'Gas masuk'), v_effective_date)
  RETURNING id INTO v_tx_id;

  IF v_total_cost > 0 THEN
    INSERT INTO public.cashflow_entries (direction, category, amount, notes, reference_id, entry_date)
    VALUES ('CASH_OUT', 'STOCK_PURCHASE', v_total_cost, format('Beli %s tabung gas', p_quantity), v_tx_id, v_effective_date);
  END IF;

  RETURN jsonb_build_object('latest_stock', v_new_stock, 'total_cost', v_total_cost);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_record_gas_sale(
  p_quantity INT,
  p_unit_sell_price BIGINT,
  p_amount_paid BIGINT,
  p_customer_id UUID DEFAULT NULL,
  p_walk_in_name TEXT DEFAULT '',
  p_notes TEXT DEFAULT '',
  p_transaction_date TIMESTAMPTZ DEFAULT now()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_stock INT;
  v_unit_cost BIGINT;
  v_new_stock INT;
  v_total_amount BIGINT;
  v_remaining_debt BIGINT;
  v_profit BIGINT;
  v_status TEXT;
  v_order_id UUID;
  v_effective_date TIMESTAMPTZ := COALESCE(p_transaction_date, now());
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_allowed_user() THEN
    RAISE EXCEPTION 'Akun Google ini tidak terdaftar sebagai pengelola GasHub.';
  END IF;
  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'Jumlah tabung harus lebih dari 0.';
  END IF;
  IF p_unit_sell_price <= 0 THEN
    RAISE EXCEPTION 'Harga jual harus lebih dari 0.';
  END IF;

  SELECT filled_stock, reference_buy_price INTO v_old_stock, v_unit_cost
  FROM public.gas_inventory
  WHERE id = 1
  FOR UPDATE;

  IF v_old_stock < p_quantity THEN
    RAISE EXCEPTION 'Stok gas tidak cukup. Sisa stok saat ini: % tabung.', v_old_stock;
  END IF;

  v_total_amount := p_quantity::BIGINT * p_unit_sell_price;

  IF p_amount_paid < 0 OR p_amount_paid > v_total_amount THEN
    RAISE EXCEPTION 'Nominal bayar tidak boleh melebihi total tagihan.';
  END IF;

  v_remaining_debt := v_total_amount - p_amount_paid;

  -- Auto-resolve or create customer from name if p_customer_id is not provided
  IF p_customer_id IS NULL THEN
    IF char_length(btrim(COALESCE(p_walk_in_name, ''))) < 2 THEN
      RAISE EXCEPTION 'Nama pelanggan wajib diisi minimal 2 huruf.';
    END IF;

    SELECT id INTO p_customer_id
    FROM public.customers
    WHERE lower(name) = lower(btrim(p_walk_in_name)) AND is_active = true
    LIMIT 1;

    IF p_customer_id IS NULL THEN
      INSERT INTO public.customers (name)
      VALUES (btrim(p_walk_in_name))
      RETURNING id INTO p_customer_id;
    END IF;
  END IF;

  IF v_remaining_debt = 0 THEN
    v_status := 'PAID';
  ELSIF p_amount_paid > 0 THEN
    v_status := 'PARTIAL';
  ELSE
    v_status := 'UNPAID';
  END IF;

  v_new_stock := v_old_stock - p_quantity;
  v_profit := (p_unit_sell_price - v_unit_cost) * p_quantity::BIGINT;

  UPDATE public.gas_inventory
  SET filled_stock = v_new_stock, updated_at = now()
  WHERE id = 1;

  INSERT INTO public.orders (
    customer_id, walk_in_name, quantity,
    unit_cost, unit_price, total_amount,
    amount_paid, remaining_debt, profit, payment_status, notes, transaction_date
  )
  VALUES (
    p_customer_id, btrim(COALESCE(p_walk_in_name, '')), p_quantity,
    v_unit_cost, p_unit_sell_price, v_total_amount,
    p_amount_paid, v_remaining_debt, v_profit, v_status, btrim(COALESCE(p_notes, '')), v_effective_date
  )
  RETURNING id INTO v_order_id;

  INSERT INTO public.stock_transactions (type, quantity, stock_after, unit_price, notes, reference_id, created_at)
  VALUES ('OUT', p_quantity, v_new_stock, p_unit_sell_price, 'Penjualan gas', v_order_id, v_effective_date);

  IF v_remaining_debt > 0 THEN
    UPDATE public.customers
    SET total_debt = total_debt + v_remaining_debt, updated_at = now()
    WHERE id = p_customer_id;
  END IF;

  IF p_amount_paid > 0 THEN
    INSERT INTO public.cashflow_entries (direction, category, amount, notes, reference_id, entry_date)
    VALUES ('CASH_IN', 'CASH_SALE', p_amount_paid, format('Penjualan %s tabung gas', p_quantity), v_order_id, v_effective_date);
  END IF;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'latest_stock', v_new_stock,
    'remaining_debt', v_remaining_debt,
    'payment_status', v_status
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_pay_customer_debt(
  p_order_id UUID,
  p_amount_paid BIGINT,
  p_notes TEXT DEFAULT '',
  p_payment_date TIMESTAMPTZ DEFAULT now()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer_id UUID;
  v_old_debt BIGINT;
  v_old_paid BIGINT;
  v_new_debt BIGINT;
  v_new_status TEXT;
  v_payment_id UUID;
  v_effective_date TIMESTAMPTZ := COALESCE(p_payment_date, now());
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_allowed_user() THEN
    RAISE EXCEPTION 'Akun Google ini tidak terdaftar sebagai pengelola GasHub.';
  END IF;
  IF p_amount_paid <= 0 THEN
    RAISE EXCEPTION 'Nominal pembayaran harus lebih dari 0.';
  END IF;

  SELECT customer_id, remaining_debt, amount_paid
  INTO v_customer_id, v_old_debt, v_old_paid
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data pesanan tidak ditemukan.';
  END IF;
  IF v_old_debt = 0 THEN
    RAISE EXCEPTION 'Pesanan ini sudah lunas.';
  END IF;
  IF p_amount_paid > v_old_debt THEN
    RAISE EXCEPTION 'Nominal bayar melebihi sisa hutang.';
  END IF;

  v_new_debt := v_old_debt - p_amount_paid;
  v_new_status := CASE WHEN v_new_debt = 0 THEN 'PAID' ELSE 'PARTIAL' END;

  UPDATE public.orders
  SET amount_paid = v_old_paid + p_amount_paid,
      remaining_debt = v_new_debt,
      payment_status = v_new_status
  WHERE id = p_order_id;

  UPDATE public.customers
  SET total_debt = GREATEST(0, total_debt - p_amount_paid),
      updated_at = now()
  WHERE id = v_customer_id;

  INSERT INTO public.debt_payments (order_id, customer_id, amount_paid, remaining_debt_after, notes, payment_date)
  VALUES (p_order_id, v_customer_id, p_amount_paid, v_new_debt, btrim(COALESCE(p_notes, '')), v_effective_date)
  RETURNING id INTO v_payment_id;

  INSERT INTO public.cashflow_entries (direction, category, amount, notes, reference_id, entry_date)
  VALUES ('CASH_IN', 'DEBT_PAYMENT', p_amount_paid, 'Bayar hutang gas', v_payment_id, v_effective_date);

  RETURN jsonb_build_object('remaining_debt', v_new_debt, 'payment_status', v_new_status);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_pay_customer_debt_by_customer(
  p_customer_id UUID,
  p_amount_paid BIGINT,
  p_notes TEXT DEFAULT '',
  p_payment_date TIMESTAMPTZ DEFAULT now()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_debt BIGINT;
  v_left_to_apply BIGINT;
  v_order RECORD;
  v_apply BIGINT;
  v_new_order_debt BIGINT;
  v_new_status TEXT;
  v_effective_date TIMESTAMPTZ := COALESCE(p_payment_date, now());
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_allowed_user() THEN
    RAISE EXCEPTION 'Akun Google ini tidak terdaftar sebagai pengelola GasHub.';
  END IF;
  IF p_amount_paid <= 0 THEN
    RAISE EXCEPTION 'Nominal pembayaran harus lebih dari 0.';
  END IF;

  SELECT total_debt INTO v_total_debt
  FROM public.customers
  WHERE id = p_customer_id AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data pelanggan tidak ditemukan.';
  END IF;
  IF v_total_debt = 0 THEN
    RAISE EXCEPTION 'Pelanggan ini tidak memiliki hutang aktif.';
  END IF;
  IF p_amount_paid > v_total_debt THEN
    RAISE EXCEPTION 'Nominal bayar melebihi total hutang pelanggan.';
  END IF;

  v_left_to_apply := p_amount_paid;

  FOR v_order IN
    SELECT id, remaining_debt, amount_paid
    FROM public.orders
    WHERE customer_id = p_customer_id
      AND remaining_debt > 0
      AND payment_status IN ('PARTIAL', 'UNPAID')
    ORDER BY transaction_date ASC, created_at ASC
    FOR UPDATE
  LOOP
    EXIT WHEN v_left_to_apply <= 0;

    v_apply := LEAST(v_left_to_apply, v_order.remaining_debt);
    v_new_order_debt := v_order.remaining_debt - v_apply;
    v_new_status := CASE WHEN v_new_order_debt = 0 THEN 'PAID' ELSE 'PARTIAL' END;

    UPDATE public.orders
    SET amount_paid = v_order.amount_paid + v_apply,
        remaining_debt = v_new_order_debt,
        payment_status = v_new_status
    WHERE id = v_order.id;

    INSERT INTO public.debt_payments (order_id, customer_id, amount_paid, remaining_debt_after, notes, payment_date)
    VALUES (v_order.id, p_customer_id, v_apply, v_new_order_debt, btrim(COALESCE(p_notes, '')), v_effective_date);

    v_left_to_apply := v_left_to_apply - v_apply;
  END LOOP;

  UPDATE public.customers
  SET total_debt = GREATEST(0, total_debt - p_amount_paid),
      updated_at = now()
  WHERE id = p_customer_id;

  INSERT INTO public.cashflow_entries (direction, category, amount, notes, reference_id, entry_date)
  VALUES ('CASH_IN', 'DEBT_PAYMENT', p_amount_paid, 'Bayar hutang gas', p_customer_id, v_effective_date);

  RETURN jsonb_build_object('remaining_debt', GREATEST(0, v_total_debt - p_amount_paid));
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_adjust_gas_stock(
  p_type TEXT,
  p_quantity INT,
  p_notes TEXT,
  p_entry_date TIMESTAMPTZ DEFAULT now()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_stock INT;
  v_new_stock INT;
  v_effective_date TIMESTAMPTZ := COALESCE(p_entry_date, now());
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_allowed_user() THEN
    RAISE EXCEPTION 'Akun Google ini tidak terdaftar sebagai pengelola GasHub.';
  END IF;
  IF p_type NOT IN ('ADJUST_ADD', 'ADJUST_SUB') THEN
    RAISE EXCEPTION 'Jenis koreksi tidak valid.';
  END IF;
  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'Jumlah koreksi harus lebih dari 0.';
  END IF;
  IF char_length(btrim(COALESCE(p_notes, ''))) < 3 THEN
    RAISE EXCEPTION 'Alasan koreksi wajib diisi.';
  END IF;

  SELECT filled_stock INTO v_old_stock
  FROM public.gas_inventory
  WHERE id = 1
  FOR UPDATE;

  IF p_type = 'ADJUST_SUB' AND v_old_stock < p_quantity THEN
    RAISE EXCEPTION 'Jumlah pengurangan melebihi sisa stok saat ini.';
  END IF;

  v_new_stock := CASE
    WHEN p_type = 'ADJUST_ADD' THEN v_old_stock + p_quantity
    ELSE v_old_stock - p_quantity
  END;

  UPDATE public.gas_inventory SET filled_stock = v_new_stock, updated_at = now() WHERE id = 1;

  INSERT INTO public.stock_transactions (type, quantity, stock_after, unit_price, notes, created_at)
  VALUES (p_type, p_quantity, v_new_stock, 0, btrim(p_notes), v_effective_date);

  RETURN jsonb_build_object('latest_stock', v_new_stock);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_void_order(
  p_order_id UUID,
  p_reason TEXT DEFAULT 'Dibatalkan'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_old_stock INT;
  v_new_stock INT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_allowed_user() THEN
    RAISE EXCEPTION 'Akun Google ini tidak terdaftar sebagai pengelola GasHub.';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data pesanan tidak ditemukan.';
  END IF;
  IF v_order.payment_status = 'VOID' THEN
    RAISE EXCEPTION 'Penjualan ini sudah dibatalkan sebelumnya.';
  END IF;

  SELECT filled_stock INTO v_old_stock
  FROM public.gas_inventory
  WHERE id = 1
  FOR UPDATE;

  v_new_stock := v_old_stock + v_order.quantity;

  UPDATE public.gas_inventory
  SET filled_stock = v_new_stock, updated_at = now()
  WHERE id = 1;

  INSERT INTO public.stock_transactions (type, quantity, stock_after, unit_price, notes, reference_id)
  VALUES (
    'ADJUST_ADD',
    v_order.quantity,
    v_new_stock,
    v_order.unit_price,
    format('Batal penjualan: %s', COALESCE(NULLIF(btrim(p_reason), ''), 'Salah input')),
    p_order_id
  );

  IF v_order.remaining_debt > 0 AND v_order.customer_id IS NOT NULL THEN
    UPDATE public.customers
    SET total_debt = GREATEST(0, total_debt - v_order.remaining_debt),
        updated_at = now()
    WHERE id = v_order.customer_id;
  END IF;

  IF v_order.amount_paid > 0 THEN
    INSERT INTO public.cashflow_entries (direction, category, amount, notes, reference_id)
    VALUES (
      'CASH_OUT',
      'ADJUSTMENT',
      v_order.amount_paid,
      format('Batal penjualan %s tabung gas', v_order.quantity),
      p_order_id
    );
  END IF;

  UPDATE public.orders
  SET payment_status = 'VOID',
      remaining_debt = 0,
      profit = 0
  WHERE id = p_order_id;

  RETURN jsonb_build_object('latest_stock', v_new_stock);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_delete_customer(p_customer_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_debt BIGINT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_allowed_user() THEN
    RAISE EXCEPTION 'Akun Google ini tidak terdaftar sebagai pengelola GasHub.';
  END IF;

  SELECT total_debt INTO v_debt
  FROM public.customers
  WHERE id = p_customer_id AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data pelanggan tidak ditemukan.';
  END IF;
  IF v_debt > 0 THEN
    RAISE EXCEPTION 'Pelanggan masih memiliki hutang aktif dan tidak bisa dihapus.';
  END IF;

  UPDATE public.customers
  SET is_active = false, updated_at = now()
  WHERE id = p_customer_id;

  RETURN jsonb_build_object('deleted', true);
END;
$$;

ALTER PUBLICATION supabase_realtime ADD TABLE
  public.gas_inventory,
  public.customers,
  public.stock_transactions,
  public.orders,
  public.debt_payments,
  public.cashflow_entries;

-- Explicit role privileges so authenticated users never hit "permission denied"
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.allowed_emails TO authenticated;
GRANT SELECT ON public.user_profiles, public.gas_inventory, public.orders, public.debt_payments TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.customers TO authenticated;
GRANT SELECT, INSERT ON public.stock_transactions TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.cashflow_entries TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_allowed_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_record_gas_in(INT, BIGINT, BIGINT, TEXT, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_record_gas_sale(INT, BIGINT, BIGINT, UUID, TEXT, TEXT, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_pay_customer_debt(UUID, BIGINT, TEXT, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_pay_customer_debt_by_customer(UUID, BIGINT, TEXT, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_adjust_gas_stock(TEXT, INT, TEXT, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_void_order(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_delete_customer(UUID) TO authenticated;
