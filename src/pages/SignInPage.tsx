import { useStore } from '../data/StoreContext';

export function SignInPage() {
  const { status, error, signIn, signOut, user } = useStore();
  return (
    <main className="signin">
      <div className="signin-mark" aria-hidden="true" />
      <h1>GilliNotRed</h1>
      <p>Check products against the chemicals you react to, and find ones that are safe.</p>
      {status === 'denied' ? (
        <>
          <p className="form-error" role="alert">
            {user?.email} doesn't have access to this product database.
          </p>
          <button type="button" className="btn btn-block" onClick={() => signOut()}>Use another account</button>
        </>
      ) : (
        <button type="button" className="btn btn-block" onClick={() => signIn()}>Sign in with Google</button>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </main>
  );
}
