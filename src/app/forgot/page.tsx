import { AuthCard, Shell } from "@/components/nearme";
import { ForgotForm } from "./ForgotForm";

export default function ForgotPage() {
  return (
    <Shell>
      <AuthCard title="שכחתי סיסמה" subtitle="כתבו את שם המשתמש או האימייל. הצוות יקבל בקשה ויתן לכם סיסמה זמנית.">
        <ForgotForm />
      </AuthCard>
    </Shell>
  );
}
