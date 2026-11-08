export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <div className="auth-centered">
        {children}
      </div>
    </div>
  );
}
