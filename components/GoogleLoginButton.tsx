import type React from 'react';
import { useId } from 'react';
import { FIELD, FIELD_LABEL, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { useGeminiAuth } from '@/hooks/useGeminiAuth';
import { useLanguage } from '@/hooks/useLanguage';

/** Signing in with Google in place of a Gemini key. */
export const GoogleLoginButton: React.FC = () => {
  const { t } = useLanguage();
  const auth = useGeminiAuth();
  const clientIdField = useId();
  const signInLabel = auth.isLoading ? 'signingIn' : 'signIn';

  return (
    <div className="space-y-3">
      {/* A site that brings its own ID needs no field. */}
      {(!auth.isConfigured || !import.meta.env.VITE_GOOGLE_CLIENT_ID) && (
        <div>
          <label htmlFor={clientIdField} className={FIELD_LABEL}>
            {t('settings:googleOAuth.clientId')}
          </label>
          <input
            id={clientIdField}
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={auth.clientId}
            onChange={(event) => auth.setOAuthClientId(event.target.value)}
            placeholder="1234567890-xxxxx.apps.googleusercontent.com"
            className={FIELD}
          />
        </div>
      )}
      {auth.isAuthenticated ? (
        <button type="button" onClick={() => void auth.logout()} className={SECONDARY_ACTION}>
          {t('settings:googleOAuth.signOut')}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void auth.login()}
          disabled={auth.isLoading || !auth.isConfigured}
          className={SECONDARY_ACTION}
        >
          {t(`settings:googleOAuth.${signInLabel}`)}
        </button>
      )}
      <p role="status" className={`text-sm ${auth.error ? 'font-semibold text-ink' : 'text-soft'}`}>
        {auth.error || auth.statusMessage}
      </p>
    </div>
  );
};
