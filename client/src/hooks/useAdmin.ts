import { useQuery } from "@tanstack/react-query";

export function useAdmin() {
  const { data: adminStatus, isLoading } = useQuery({
    queryKey: ["/api/admin/status"],
    retry: false,
  });
  
  const isAdmin = (adminStatus && typeof adminStatus === 'object' && 'isAdmin' in adminStatus) 
    ? adminStatus.isAdmin 
    : false;
  
  return {
    isLoading,
    isAdmin,
    isAuthenticated: isAdmin, // For admin, authentication means admin access
  };
}