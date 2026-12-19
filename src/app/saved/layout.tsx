// The page is a client component and cannot export metadata itself; without
// this the tab read as the site's generic title.
export const metadata = {
  title: 'Saved passages',
  description: 'Passages and clips you have kept from Fī Riyāḍ al-Tafsīr, stored in this browser.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
