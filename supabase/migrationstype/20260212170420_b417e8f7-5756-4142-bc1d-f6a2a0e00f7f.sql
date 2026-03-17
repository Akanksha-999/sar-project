
-- User roles enum and table
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT,
  organization TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Protected regions (India) - store GeoJSON as JSONB
CREATE TABLE public.protected_regions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  region_type TEXT NOT NULL DEFAULT 'national_park',
  state TEXT,
  area_sq_km NUMERIC,
  geometry JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.protected_regions ENABLE ROW LEVEL SECURITY;

-- Detection jobs
CREATE TABLE public.detection_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  area_of_interest JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  progress INTEGER DEFAULT 0,
  t1_date DATE,
  t2_date DATE,
  results_summary JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.detection_jobs ENABLE ROW LEVEL SECURITY;

-- Illegal activity alerts
CREATE TABLE public.illegal_activity_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  detection_job_id UUID REFERENCES public.detection_jobs(id) ON DELETE CASCADE NOT NULL,
  severity TEXT NOT NULL DEFAULT 'warning',
  title TEXT NOT NULL,
  description TEXT,
  location JSONB NOT NULL,
  before_image_url TEXT,
  after_image_url TEXT,
  change_percentage NUMERIC,
  status TEXT NOT NULL DEFAULT 'new',
  reviewed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.illegal_activity_alerts ENABLE ROW LEVEL SECURITY;

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_detection_jobs_updated_at BEFORE UPDATE ON public.detection_jobs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_alerts_updated_at BEFORE UPDATE ON public.illegal_activity_alerts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS Policies

-- user_roles: users can read their own roles
CREATE POLICY "Users can read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

-- profiles
CREATE POLICY "Users can read own profile" ON public.profiles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- protected_regions: public read
CREATE POLICY "Anyone can read protected regions" ON public.protected_regions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage protected regions" ON public.protected_regions FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- detection_jobs
CREATE POLICY "Users can read own jobs" ON public.detection_jobs FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can create jobs" ON public.detection_jobs FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own jobs" ON public.detection_jobs FOR UPDATE TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can delete own jobs" ON public.detection_jobs FOR DELETE TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- illegal_activity_alerts
CREATE POLICY "Users can read alerts for own jobs" ON public.illegal_activity_alerts FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.detection_jobs WHERE id = detection_job_id AND user_id = auth.uid())
  OR public.has_role(auth.uid(), 'admin')
);
CREATE POLICY "System can create alerts" ON public.illegal_activity_alerts FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update alerts" ON public.illegal_activity_alerts FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete alerts" ON public.illegal_activity_alerts FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Seed some Indian protected regions
INSERT INTO public.protected_regions (name, region_type, state, area_sq_km, geometry) VALUES
('Jim Corbett National Park', 'national_park', 'Uttarakhand', 520.82, '{"type":"Polygon","coordinates":[[[78.7,29.4],[79.2,29.4],[79.2,29.7],[78.7,29.7],[78.7,29.4]]]}'),
('Kaziranga National Park', 'national_park', 'Assam', 858.98, '{"type":"Polygon","coordinates":[[[93.0,26.5],[93.7,26.5],[93.7,26.8],[93.0,26.8],[93.0,26.5]]]}'),
('Ranthambore National Park', 'national_park', 'Rajasthan', 392.0, '{"type":"Polygon","coordinates":[[[76.3,25.9],[76.6,25.9],[76.6,26.1],[76.3,26.1],[76.3,25.9]]]}'),
('Sundarbans National Park', 'national_park', 'West Bengal', 1330.10, '{"type":"Polygon","coordinates":[[[88.6,21.8],[89.1,21.8],[89.1,22.1],[88.6,22.1],[88.6,21.8]]]}'),
('Gir National Park', 'national_park', 'Gujarat', 1412.0, '{"type":"Polygon","coordinates":[[[70.7,21.0],[71.2,21.0],[71.2,21.3],[70.7,21.3],[70.7,21.0]]]}'),
('Bandipur National Park', 'national_park', 'Karnataka', 874.20, '{"type":"Polygon","coordinates":[[[76.1,11.6],[76.5,11.6],[76.5,11.9],[76.1,11.9],[76.1,11.6]]]}'),
('Periyar National Park', 'wildlife_sanctuary', 'Kerala', 925.0, '{"type":"Polygon","coordinates":[[[76.9,9.3],[77.3,9.3],[77.3,9.6],[76.9,9.6],[76.9,9.3]]]}'),
('Kanha National Park', 'national_park', 'Madhya Pradesh', 940.0, '{"type":"Polygon","coordinates":[[[80.5,22.2],[81.0,22.2],[81.0,22.5],[80.5,22.5],[80.5,22.2]]]}');
