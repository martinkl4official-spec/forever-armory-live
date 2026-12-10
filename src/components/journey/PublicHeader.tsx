import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { BrandMark } from "@/components/eclipse/BrandMark";

export function PublicHeader({ account = false }: { account?: boolean }) {
  return (
    <header className="public-header">
      <div>
        <Link to="/" aria-label="Forever Armory home">
          <BrandMark />
        </Link>
        <nav aria-label="Public navigation">
          <Link to="/lookup">Character lookup</Link>
          {!account && (
            <Link to="/auth" search={{ mode: "login" }} className="public-login">
              Log in <ArrowUpRight size={15} aria-hidden />
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
