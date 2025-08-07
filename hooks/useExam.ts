import { useMutation, useQueryClient } from "@tanstack/react-query";
import { examSessionService } from "@/services/exam";
import { toast } from "@/hooks/use-toast";

export const examSessionKeys = {
  all: ["examSessions"] as const,
  lists: () => [...examSessionKeys.all, "list"] as const,
};

export function useCreateExamSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: examSessionService.createExamSession,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: examSessionKeys.all });
      
      toast({
        title: "Uğurlu",
        description: "İmtahan sessiyası yaradıldı.",
      });
      
      console.log("Session yaradıldı:", data);
    },
    onError: (error: any) => {
      const message = error.message || "İmtahan sessiyası yaradılarkən xəta baş verdi";
      
      toast({
        title: "Xəta",
        description: message,
        variant: "destructive",
      });
      
      console.error("Exam session xətası:", error);
    },
  });
}
