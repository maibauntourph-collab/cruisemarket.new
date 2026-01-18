import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type SiteSetting } from "@shared/schema";
import { useToast } from "@/hooks/use-toast"; // Assuming use-toast handles notifications

export function useSiteSettings() {
    const queryClient = useQueryClient();
    const { toast } = useToast();

    const { data: settings, isLoading } = useQuery<SiteSetting[]>({
        queryKey: ["site-settings"],
        queryFn: async () => {
            const response = await fetch("/api/admin/settings");
            if (!response.ok) {
                throw new Error("Failed to fetch site settings");
            }
            return response.json();
        },
    });

    const updateSettingMutation = useMutation({
        mutationFn: async ({ key, value }: { key: string; value: string }) => {
            const response = await fetch(`/api/admin/settings/${key}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ value }),
            });

            if (!response.ok) {
                throw new Error("Failed to update site setting");
            }

            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["site-settings"] });
            toast({
                title: "Success",
                description: "Setting updated successfully",
            });
        },
        onError: (error: Error) => {
            toast({
                title: "Error",
                description: error.message,
                variant: "destructive",
            });
        },
    });

    const getSetting = (key: string) => {
        return settings?.find((s) => s.key === key)?.value;
    };

    return {
        settings,
        isLoading,
        updateSetting: updateSettingMutation.mutateAsync,
        getSetting,
    };
}
