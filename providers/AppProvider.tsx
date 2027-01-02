"use client";

import { MotionConfig } from "framer-motion";
import { GoogleOAuthProvider } from "@react-oauth/google";
import StoreProvider from "@/providers/StoreProvider";
import { LanguageProvider } from "@/providers/LanguageProvider";
import { SmoothScrollProvider } from "@/providers/SmoothScrollProvider";

export default function AppProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}>
        <LanguageProvider>
          <SmoothScrollProvider>
            <StoreProvider>{children}</StoreProvider>
          </SmoothScrollProvider>
        </LanguageProvider>
      </GoogleOAuthProvider>
    </MotionConfig>
  );
}
