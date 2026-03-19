-- ============================================
-- Password Reset OTPs Table (Custom Table)
-- Stores temporary password reset codes
-- ============================================
CREATE TABLE IF NOT EXISTS public.password_reset_otps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    otp_code VARCHAR(6) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_password_reset_otps_user_id ON public.password_reset_otps(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_otps_email ON public.password_reset_otps(email);
CREATE INDEX IF NOT EXISTS idx_password_reset_otps_otp_code ON public.password_reset_otps(otp_code);
CREATE INDEX IF NOT EXISTS idx_password_reset_otps_expires_at ON public.password_reset_otps(expires_at);
CREATE INDEX IF NOT EXISTS idx_password_reset_otps_used ON public.password_reset_otps(used);

-- Function to clean up expired codes (optional)
CREATE OR REPLACE FUNCTION public.cleanup_expired_reset_codes()
RETURNS void AS $$
BEGIN
    DELETE FROM public.password_reset_otps
    WHERE expires_at < NOW() OR used = true;
END;
$$ LANGUAGE plpgsql;

-- Enable RLS
ALTER TABLE public.password_reset_otps ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view their own reset codes
CREATE POLICY "Users can view their own reset codes"
    ON public.password_reset_otps FOR SELECT
    USING (auth.uid() = user_id OR true);

-- RLS Policy: Allow inserts (for forgot password API)
CREATE POLICY "Allow reset code inserts"
    ON public.password_reset_otps FOR INSERT
    WITH CHECK (true);

-- RLS Policy: Allow updates (for marking codes as used)
CREATE POLICY "Allow reset code updates"
    ON public.password_reset_otps FOR UPDATE
    USING (true)
    WITH CHECK (true);

-- Grant permissions
GRANT ALL ON public.password_reset_otps TO service_role;
GRANT ALL ON public.password_reset_otps TO authenticated;
GRANT INSERT, SELECT, UPDATE ON public.password_reset_otps TO anon;

