import {createFileRoute, useNavigate} from '@tanstack/react-router';
import {AdminPanel} from '@/components/store/AdminPanel';

export const Route = createFileRoute('/login-admin')({
  head: () => ({
    meta: [
      {title: 'Admin Console — Petals Crystal Store'},
      {name: 'description', content: 'Secure store administration panel for Petals Crystal Store.'},
      {property: 'og:title', content: 'Admin Console — Petals Crystal Store'},
      {property: 'og:description', content: 'Secure store administration panel.'},
      {property: 'og:type', content: 'website'},
      {name: 'twitter:card', content: 'summary'},
    ],
  }),
  component: LoginAdminPage,
});

function LoginAdminPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F1A16]">
      <AdminPanel
        onCatalogChanged={() => {}}
        onClose={() => {
          void navigate({to: '/'});
        }}
      />
    </div>
  );
}