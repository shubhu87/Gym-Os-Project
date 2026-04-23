-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('owner', 'manager', 'receptionist', 'trainer', 'accountant', 'member');
CREATE TYPE public.subscription_tier AS ENUM ('trial', 'starter', 'growth', 'multi_branch', 'enterprise');
CREATE TYPE public.subscription_status AS ENUM ('trialing', 'active', 'past_due', 'canceled', 'expired');
CREATE TYPE public.member_status AS ENUM ('active', 'inactive', 'archived');
CREATE TYPE public.membership_status AS ENUM ('active', 'frozen', 'expired', 'cancelled');
CREATE TYPE public.invoice_status AS ENUM ('draft', 'pending', 'paid', 'failed', 'refunded', 'cancelled');
CREATE TYPE public.payment_method AS ENUM ('cash', 'card', 'upi', 'netbanking', 'stripe', 'other');
CREATE TYPE public.payment_status AS ENUM ('pending', 'succeeded', 'failed', 'refunded');
CREATE TYPE public.attendance_method AS ENUM ('qr', 'rfid', 'manual');
CREATE TYPE public.lead_stage AS ENUM ('new', 'contacted', 'trial', 'negotiation', 'converted', 'lost');

-- ============ TIMESTAMP TRIGGER ============
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

-- ============ GYMS ============
CREATE TABLE public.gyms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  gst_number TEXT,
  logo_url TEXT,
  primary_color TEXT,
  owner_user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_gyms_updated BEFORE UPDATE ON public.gyms FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, gym_id, role)
);
CREATE INDEX idx_user_roles_user ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_gym ON public.user_roles(gym_id);

-- ============ SECURITY DEFINER HELPERS ============
CREATE OR REPLACE FUNCTION public.has_gym_role(_user_id UUID, _gym_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND gym_id = _gym_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.is_gym_member(_user_id UUID, _gym_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND gym_id = _gym_id);
$$;

CREATE OR REPLACE FUNCTION public.can_manage_gym(_user_id UUID, _gym_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND gym_id = _gym_id AND role IN ('owner','manager'));
$$;

CREATE OR REPLACE FUNCTION public.can_operate_gym(_user_id UUID, _gym_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND gym_id = _gym_id AND role IN ('owner','manager','receptionist','accountant'));
$$;

CREATE OR REPLACE FUNCTION public.user_gym_ids(_user_id UUID)
RETURNS SETOF UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT DISTINCT gym_id FROM public.user_roles WHERE user_id = _user_id;
$$;

-- ============ BRANCHES ============
CREATE TABLE public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_branches_gym ON public.branches(gym_id);
CREATE TRIGGER trg_branches_updated BEFORE UPDATE ON public.branches FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ SUBSCRIPTIONS (gym SaaS) ============
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL UNIQUE REFERENCES public.gyms(id) ON DELETE CASCADE,
  tier subscription_tier NOT NULL DEFAULT 'trial',
  status subscription_status NOT NULL DEFAULT 'trialing',
  trial_ends_at TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_subs_updated BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ PLANS ============
CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  duration_days INTEGER NOT NULL CHECK (duration_days > 0),
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_plans_gym ON public.plans(gym_id);
CREATE TRIGGER trg_plans_updated BEFORE UPDATE ON public.plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ MEMBERS ============
CREATE TABLE public.members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  dob DATE,
  gender TEXT,
  address TEXT,
  emergency_contact TEXT,
  medical_notes TEXT,
  qr_code TEXT UNIQUE DEFAULT gen_random_uuid()::text,
  status member_status NOT NULL DEFAULT 'active',
  joined_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_members_gym ON public.members(gym_id);
CREATE INDEX idx_members_status ON public.members(status);
CREATE INDEX idx_members_phone ON public.members(phone);
CREATE TRIGGER trg_members_updated BEFORE UPDATE ON public.members FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ MEMBERSHIPS ============
CREATE TABLE public.memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.plans(id),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  frozen_days INTEGER NOT NULL DEFAULT 0,
  status membership_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_memberships_gym ON public.memberships(gym_id);
CREATE INDEX idx_memberships_member ON public.memberships(member_id);
CREATE INDEX idx_memberships_status ON public.memberships(status);
CREATE TRIGGER trg_memberships_updated BEFORE UPDATE ON public.memberships FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ ATTENDANCE ============
CREATE TABLE public.attendance_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  checkin_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  checkout_at TIMESTAMPTZ,
  method attendance_method NOT NULL DEFAULT 'manual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_attendance_gym ON public.attendance_logs(gym_id);
CREATE INDEX idx_attendance_member ON public.attendance_logs(member_id);
CREATE INDEX idx_attendance_checkin ON public.attendance_logs(checkin_at DESC);

-- ============ INVOICES ============
CREATE TABLE public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  membership_id UUID REFERENCES public.memberships(id) ON DELETE SET NULL,
  invoice_number TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  tax NUMERIC(10,2) NOT NULL DEFAULT 0,
  total NUMERIC(10,2) NOT NULL CHECK (total >= 0),
  status invoice_status NOT NULL DEFAULT 'pending',
  due_date DATE,
  paid_at TIMESTAMPTZ,
  stripe_session_id TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (gym_id, invoice_number)
);
CREATE INDEX idx_invoices_gym ON public.invoices(gym_id);
CREATE INDEX idx_invoices_member ON public.invoices(member_id);
CREATE INDEX idx_invoices_status ON public.invoices(status);
CREATE TRIGGER trg_invoices_updated BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ PAYMENTS ============
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  method payment_method NOT NULL DEFAULT 'cash',
  status payment_status NOT NULL DEFAULT 'succeeded',
  gateway_ref TEXT,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_payments_gym ON public.payments(gym_id);
CREATE INDEX idx_payments_invoice ON public.payments(invoice_id);

-- ============ LEADS ============
CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  source TEXT,
  stage lead_stage NOT NULL DEFAULT 'new',
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  lost_reason TEXT,
  next_followup_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_leads_gym ON public.leads(gym_id);
CREATE INDEX idx_leads_stage ON public.leads(stage);
CREATE TRIGGER trg_leads_updated BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.lead_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_lead_act_lead ON public.lead_activities(lead_id);

-- ============ ENABLE RLS ============
ALTER TABLE public.gyms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_activities ENABLE ROW LEVEL SECURITY;

-- ============ RLS POLICIES ============

-- gyms: members of a gym can view; only owner can update; anyone authenticated can insert (signup)
CREATE POLICY "View own gyms" ON public.gyms FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), id));
CREATE POLICY "Insert gym on signup" ON public.gyms FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = owner_user_id);
CREATE POLICY "Owner can update gym" ON public.gyms FOR UPDATE TO authenticated
  USING (public.has_gym_role(auth.uid(), id, 'owner'));
CREATE POLICY "Owner can delete gym" ON public.gyms FOR DELETE TO authenticated
  USING (public.has_gym_role(auth.uid(), id, 'owner'));

-- profiles: anyone can view their own; users can update their own
CREATE POLICY "View own profile" ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Insert own profile" ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

-- user_roles: view roles in your gyms; only owner/manager can assign
CREATE POLICY "View roles in my gyms" ON public.user_roles FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), gym_id));
CREATE POLICY "Owner inserts initial role" ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id OR public.can_manage_gym(auth.uid(), gym_id));
CREATE POLICY "Manager updates roles" ON public.user_roles FOR UPDATE TO authenticated
  USING (public.can_manage_gym(auth.uid(), gym_id));
CREATE POLICY "Manager deletes roles" ON public.user_roles FOR DELETE TO authenticated
  USING (public.can_manage_gym(auth.uid(), gym_id));

-- branches
CREATE POLICY "View branches" ON public.branches FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), gym_id));
CREATE POLICY "Manage branches" ON public.branches FOR ALL TO authenticated
  USING (public.can_manage_gym(auth.uid(), gym_id))
  WITH CHECK (public.can_manage_gym(auth.uid(), gym_id));

-- subscriptions
CREATE POLICY "View subscription" ON public.subscriptions FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), gym_id));
CREATE POLICY "Owner inserts subscription" ON public.subscriptions FOR INSERT TO authenticated
  WITH CHECK (public.has_gym_role(auth.uid(), gym_id, 'owner'));
CREATE POLICY "Owner updates subscription" ON public.subscriptions FOR UPDATE TO authenticated
  USING (public.has_gym_role(auth.uid(), gym_id, 'owner'));

-- plans
CREATE POLICY "View plans" ON public.plans FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), gym_id));
CREATE POLICY "Manage plans" ON public.plans FOR ALL TO authenticated
  USING (public.can_manage_gym(auth.uid(), gym_id))
  WITH CHECK (public.can_manage_gym(auth.uid(), gym_id));

-- members
CREATE POLICY "View members" ON public.members FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), gym_id));
CREATE POLICY "Operate members" ON public.members FOR ALL TO authenticated
  USING (public.can_operate_gym(auth.uid(), gym_id))
  WITH CHECK (public.can_operate_gym(auth.uid(), gym_id));

-- memberships
CREATE POLICY "View memberships" ON public.memberships FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), gym_id));
CREATE POLICY "Operate memberships" ON public.memberships FOR ALL TO authenticated
  USING (public.can_operate_gym(auth.uid(), gym_id))
  WITH CHECK (public.can_operate_gym(auth.uid(), gym_id));

-- attendance
CREATE POLICY "View attendance" ON public.attendance_logs FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), gym_id));
CREATE POLICY "Insert attendance" ON public.attendance_logs FOR INSERT TO authenticated
  WITH CHECK (public.can_operate_gym(auth.uid(), gym_id));
CREATE POLICY "Update attendance" ON public.attendance_logs FOR UPDATE TO authenticated
  USING (public.can_operate_gym(auth.uid(), gym_id));

-- invoices
CREATE POLICY "View invoices" ON public.invoices FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), gym_id));
CREATE POLICY "Operate invoices" ON public.invoices FOR ALL TO authenticated
  USING (public.can_operate_gym(auth.uid(), gym_id))
  WITH CHECK (public.can_operate_gym(auth.uid(), gym_id));

-- payments
CREATE POLICY "View payments" ON public.payments FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), gym_id));
CREATE POLICY "Operate payments" ON public.payments FOR ALL TO authenticated
  USING (public.can_operate_gym(auth.uid(), gym_id))
  WITH CHECK (public.can_operate_gym(auth.uid(), gym_id));

-- leads
CREATE POLICY "View leads" ON public.leads FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), gym_id));
CREATE POLICY "Operate leads" ON public.leads FOR ALL TO authenticated
  USING (public.can_operate_gym(auth.uid(), gym_id))
  WITH CHECK (public.can_operate_gym(auth.uid(), gym_id));

-- lead_activities
CREATE POLICY "View lead activities" ON public.lead_activities FOR SELECT TO authenticated
  USING (public.is_gym_member(auth.uid(), gym_id));
CREATE POLICY "Insert lead activities" ON public.lead_activities FOR INSERT TO authenticated
  WITH CHECK (public.can_operate_gym(auth.uid(), gym_id));

-- ============ AUTO-CREATE PROFILE ON SIGNUP ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'phone'
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();