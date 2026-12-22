import { Landing } from "@/components/Landing";
import {
  GITHUB_ISSUES_URL,
  GITHUB_RELEASES_URL,
  GITHUB_REPO_URL,
  getLatestRelease,
} from "@/lib/release";

export const revalidate = 1800;

export default async function HomePage() {
  const release = await getLatestRelease();
  return (
    <Landing
      release={release}
      githubUrl={GITHUB_REPO_URL}
      releasesUrl={GITHUB_RELEASES_URL}
      issuesUrl={GITHUB_ISSUES_URL}
    />
  );
}
