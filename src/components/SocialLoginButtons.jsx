import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import GoogleIcon from "@/components/GoogleIcon";
import { MicrosoftIcon, AppleIcon, FacebookIcon } from "@/components/ProviderIcons";
import { signInWithProvider } from "@/lib/authMfaFlow";

const PROVIDERS = [
  { id: "google", label: "Google", Icon: GoogleIcon },
  { id: "microsoft", label: "Microsoft", Icon: MicrosoftIcon },
  { id: "apple", label: "Apple", Icon: AppleIcon },
  { id: "facebook", label: "Facebook", Icon: FacebookIcon },
];

export default function SocialLoginButtons({ returnTo = "/", onError }) {
  const [loading, setLoading] = useState(null);

  const handle = async (id) => {
    setLoading(id);
    onError?.("");
    try {
      await signInWithProvider(id, returnTo);
    } catch (err) {
      onError?.(err.message || "Não foi possível iniciar o login social.");
      setLoading(null);
    }
  };

  return (
    <div className="grid grid-cols-2 gap-2 mb-6">
      {PROVIDERS.map(({ id, label, Icon }) => (
        <Button
          key={id}
          type="button"
          variant="outline"
          className="h-12 text-sm font-medium"
          onClick={() => handle(id)}
          disabled={Boolean(loading)}
        >
          {loading === id ? (
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
          ) : (
            <Icon className="w-5 h-5 mr-2" />
          )}
          {label}
        </Button>
      ))}
    </div>
  );
}