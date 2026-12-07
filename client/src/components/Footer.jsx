import { ArrowUp } from 'lucide-react';
import { usePortfolio } from '../data/portfolio';

export default function Footer() {
  const { profile } = usePortfolio();
  return <footer><div className="wrap">
    <span>© {new Date().getFullYear()} {profile.name}</span>
    <a href="#home" className="text-link">Back to top <ArrowUp /></a>
  </div></footer>;
}