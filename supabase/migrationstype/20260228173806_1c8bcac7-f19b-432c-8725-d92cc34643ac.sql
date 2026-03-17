
-- Allow authenticated users to insert their own protected regions
-- Add user_id column to track who created the region
ALTER TABLE public.protected_regions ADD COLUMN user_id uuid;

-- Create policy for authenticated users to insert regions
CREATE POLICY "Authenticated users can create regions"
ON public.protected_regions
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- Create policy for users to update their own regions
CREATE POLICY "Users can update own regions"
ON public.protected_regions
FOR UPDATE
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

-- Create policy for users to delete their own regions
CREATE POLICY "Users can delete own regions"
ON public.protected_regions
FOR DELETE
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

-- Create storage bucket for GeoJSON/Shapefile uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('region-uploads', 'region-uploads', false);

-- Storage policy: authenticated users can upload
CREATE POLICY "Users can upload region files"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'region-uploads' AND auth.uid() IS NOT NULL);

-- Storage policy: users can read own uploads
CREATE POLICY "Users can read own region files"
ON storage.objects
FOR SELECT
USING (bucket_id = 'region-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);
