import { AppProviders } from "@/components/shared/AppProviders";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AppProviders>{children}</AppProviders>;
}
