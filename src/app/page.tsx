"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Icon } from "@/components/Icon";

export default function LoginPage() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSubmitting(true);

    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setErrorMessage(result.error ?? "Unable to sign in. Please try again.");
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setErrorMessage("Unable to reach the sign-in service. Check the server and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-showcase" aria-label="Advocate Case Manager">
        <div className="showcase-top">
          <Link className="brand-logo-link" href="/" aria-label="Advocate Case Manager home">
            <Image className="brand-logo showcase-logo" src="/advocate-case-manager-logo.png" alt="Advocate Case Manager" width={840} height={768} priority />
          </Link>
          <span className="showcase-label">PRACTICE MANAGEMENT</span>
        </div>

        <div className="showcase-content">
          <div className="showcase-kicker"><span /> BUILT FOR THE PRACTICE OF LAW</div>
          <h1>Every case.<br />Every detail.<br /><em>In good hands.</em></h1>
          <p>One considered workspace for your clients, matters and court calendar.</p>
        </div>

        <div className="court-illustration" aria-hidden="true">
          <div className="illustration-sun" />
          <svg viewBox="0 0 640 290" fill="none">
            <path d="M75 238h490M105 222h430M132 205h376" stroke="currentColor" strokeWidth="2" />
            <path d="M146 154 320 66l174 88H146Z" fill="currentColor" fillOpacity=".13" stroke="currentColor" strokeWidth="2" />
            <path d="M168 151h304v15H168zM179 166v51m49-51v51m48-51v51m88-51v51m48-51v51m48-51v51M159 217h322" stroke="currentColor" strokeWidth="3" />
            <path d="M308 67c4-17 20-28 37-25m-3-7 4 8-9 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M80 238h480l-17 13H97l-17-13Z" fill="currentColor" fillOpacity=".16" stroke="currentColor" strokeWidth="2" />
          </svg>
          <span className="illustration-caption">JUSTICE · DILIGENCE · TRUST</span>
        </div>

        <div className="showcase-footer"><span>Designed for focused legal work</span><span>EST. WITH PURPOSE</span></div>
      </section>

      <section className="login-panel">
        <div className="login-panel-inner">
          <div className="mobile-brand">
            <Image className="brand-logo mobile-logo" src="/advocate-case-manager-logo.png" alt="Advocate Case Manager" width={840} height={768} />
          </div>
          <div className="login-heading">
            <span className="eyebrow">WELCOME BACK</span>
            <h2>Sign in to your workspace</h2>
            <p>Enter your details to continue to your practice dashboard.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="email">Work email</label>
            <div className="input-wrap">
              <Icon name="mail" />
              <input id="email" name="email" type="email" placeholder="name@yourfirm.com" autoComplete="email" required />
            </div>

            <div className="password-label">
              <label htmlFor="password">Password</label>
              <span className="password-help">Ask your workspace admin</span>
            </div>
            <div className="input-wrap">
              <Icon name="lock" />
              <input id="password" name="password" type="password" placeholder="Enter your password" autoComplete="current-password" required />
            </div>

            <button className="button button-primary login-submit" type="submit" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"} <Icon name="arrow-right" />
            </button>
          </form>
          {errorMessage && <p className="login-error" role="alert">{errorMessage}</p>}

          <div className="login-security"><Icon name="shield" /><span>Protected by a secure, HTTP-only session.</span></div>
          <p className="login-demo-note">Use the account created by your workspace administrator.</p>
          <div className="login-bottom"><span>© 2026 Advocate Case Manager</span><span>Contact your workspace admin for help</span></div>
        </div>
      </section>
    </main>
  );
}
