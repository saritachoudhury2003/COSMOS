// app/(auth)/layout.tsx
// Simple passthrough — NO <html> or <body> tags here, those only go in app/layout.tsx

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}