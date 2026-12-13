import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getDictionary } from '@celestyria/i18n';
import { LogoMaster } from '@/components/brand/Logo';
import { AuthForm } from '@/components/forms/AuthForm';
import { getSessionUser } from '@/lib/auth';
import { resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const user = await getSessionUser();
  if (user) redirect(locale === 'it' ? '/account' : '/en/account');

  return (
    <div className="contenitore flex min-h-[70vh] items-center justify-center py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <LogoMaster width={190} className="mx-auto" />
          <h1 className="mt-6 font-titoli text-[1.9rem] text-bosco">{t.auth.loginTitle}</h1>
          <p className="mt-2 text-[0.875rem] text-testo-soft">{t.auth.loginIntro}</p>
        </div>
        <div className="scheda p-6 sm:p-8">
          <AuthForm
            mode="login"
            locale={locale}
            labels={{
              email: t.auth.email,
              password: t.auth.password,
              name: t.auth.name,
              login: t.auth.login,
              register: t.auth.register,
              passwordHint: t.auth.passwordHint,
              privacy: t.auth.privacy,
              newsletter: t.auth.newsletter,
              invalid: t.auth.invalid,
              genericError: t.auth.genericError,
              emailTaken: t.auth.emailTaken,
              forgot: t.auth.forgot,
              noAccount: t.auth.noAccount,
              hasAccount: t.auth.hasAccount,
              loginTitle: t.auth.loginTitle,
              registerTitle: t.auth.registerTitle,
            }}
          />
        </div>
        <p className="mt-4 text-center text-[0.75rem] leading-relaxed text-testo-muto">
          {locale === 'it'
            ? 'La procedura di recupero password richiede il servizio email configurato. Se non ricevi il link, scrivi all’atelier.'
            : 'Password recovery requires the email service to be configured. If you do not receive the link, write to the atelier.'}
        </p>
      </div>
    </div>
  );
}
