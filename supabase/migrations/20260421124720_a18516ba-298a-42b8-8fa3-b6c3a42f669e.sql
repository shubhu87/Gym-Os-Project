-- Fix privilege escalation on user_roles
DROP POLICY IF EXISTS "Owner inserts initial role" ON public.user_roles;

-- Allow a user to insert ONLY the 'owner' role for themselves on a gym they own
CREATE POLICY "Self insert owner on own gym" ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND role = 'owner'
    AND EXISTS (SELECT 1 FROM public.gyms g WHERE g.id = gym_id AND g.owner_user_id = auth.uid())
  );

-- Owners/managers can assign roles to OTHER users in gyms they manage
CREATE POLICY "Manager assigns roles" ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_gym(auth.uid(), gym_id));

-- Add missing delete policies
CREATE POLICY "Operate delete attendance" ON public.attendance_logs FOR DELETE TO authenticated
  USING (public.can_operate_gym(auth.uid(), gym_id));

CREATE POLICY "Operate delete lead activities" ON public.lead_activities FOR DELETE TO authenticated
  USING (public.can_operate_gym(auth.uid(), gym_id));