-- Function to get all users with emails (admin only)
-- Run this in your Supabase SQL editor

CREATE OR REPLACE FUNCTION get_users_with_emails()
RETURNS TABLE (
  id UUID,
  display_name TEXT,
  email TEXT,
  role TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Check if the current user is an admin
  IF NOT EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Access denied. Admin role required.';
  END IF;

  -- Return users with emails from auth.users
  RETURN QUERY
  SELECT 
    up.id,
    up.display_name,
    au.email::TEXT,
    up.role
  FROM user_profiles up
  INNER JOIN auth.users au ON up.id = au.id
  ORDER BY up.display_name NULLS LAST, au.email;
END;
$$;

-- Grant execute permission to authenticated users
-- (The function itself checks for admin role)
GRANT EXECUTE ON FUNCTION get_users_with_emails() TO authenticated;
