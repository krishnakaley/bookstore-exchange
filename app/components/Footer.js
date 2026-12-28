import Link from 'next/link';

export default function Footer() {
  const link = 'text-[#D9D2BE] hover:text-white hover:underline';
  return (
    <footer className="mt-10 border-t-[3px] border-spine bg-spine-dark px-5 py-5 text-center text-xs text-[#B9B39F]">
      © {new Date().getFullYear()} BookSwap — student project
      <span className="mx-2">|</span>
      <Link href="/about" className={link}>
        About
      </Link>
      <span className="mx-2">|</span>
      <a
        href="https://github.com/krishnakaley/bookstore-exchange"
        target="_blank"
        rel="noreferrer"
        className={link}
      >
        GitHub
      </a>
    </footer>
  );
}
