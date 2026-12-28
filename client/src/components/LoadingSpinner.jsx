export default function LoadingSpinner({ label = 'Loading...', fullPage = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-emerald-200 border-t-emerald-600" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );

  if (fullPage) {
    return <div className="flex min-h-[60vh] items-center justify-center">{content}</div>;
  }

  return content;
}
