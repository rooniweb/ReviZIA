import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AuthPage from "@/pages/AuthPage";
import { VISITOR_ACCOUNT } from "@/lib/visitorAccount";

const { signIn, toast } = vi.hoisted(() => ({ signIn: vi.fn(), toast: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signInWithPassword: signIn } } }));
vi.mock("@/i18n/LanguageContext", () => ({ useLanguage: () => ({ lang: "fr", toggleLang: vi.fn() }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));

describe("Shared visitor login", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("fills both credentials only when the visitor button is clicked", () => {
    const { container } = render(<MemoryRouter><AuthPage /></MemoryRouter>);
    const email = container.querySelector('input[type="email"]') as HTMLInputElement;
    const password = container.querySelector('input[type="password"]') as HTMLInputElement;
    expect(email.value).toBe("");
    expect(password.value).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Préremplir le compte visiteur" }));
    expect(email.value).toBe(VISITOR_ACCOUNT.email);
    expect(password.value).toBe(VISITOR_ACCOUNT.password);
    expect(signIn).not.toHaveBeenCalled();
  });

  it("submits the prefilled account through normal authentication and reports failure", async () => {
    signIn.mockResolvedValue({ data: { user: null }, error: { message: "Connexion impossible" } });
    const { container } = render(<MemoryRouter><AuthPage /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Préremplir le compte visiteur" }));
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(signIn).toHaveBeenCalledWith(VISITOR_ACCOUNT));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" })));
  });
});