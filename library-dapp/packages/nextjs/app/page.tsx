"use client";

import { useState, useEffect } from "react";
import { useAccount, useSigner } from "wagmi";
import { ethers } from "ethers";
import { yourContractAbi } from "~~/generated/deployedContracts";

// Адрес контракта на локальной сети
const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

export default function HomePage() {
  const { data: account } = useAccount();
  const { data: signer } = useSigner();

  const [bookId, setBookId] = useState<number | null>(null);
  const [bookInfo, setBookInfo] = useState<any>(null);

  const contract = signer
    ? new ethers.Contract(contractAddress, yourContractAbi, signer)
    : null;

  const fetchBook = async () => {
    if (!contract || bookId === null) return;
    try {
      const book = await contract.getBook(bookId);
      setBookInfo(book);
    } catch (err) {
      console.error("Error fetching book:", err);
    }
  };

  useEffect(() => {
    fetchBook();
  }, [bookId, contract]);

  return (
    <div style={{ padding: "2rem" }}>
      <h1>Corporate Library DApp</h1>
      <p>Connected account: {account?.address}</p>

      <div style={{ marginTop: "1rem" }}>
        <input
          type="number"
          placeholder="Book ID"
          value={bookId ?? ""}
          onChange={(e) => setBookId(Number(e.target.value))}
        />
        <button onClick={fetchBook} style={{ marginLeft: "0.5rem" }}>
          Fetch Book
        </button>
      </div>

      {bookInfo && (
        <div style={{ marginTop: "1rem" }}>
          <h2>Book Info</h2>
          <pre>{JSON.stringify(bookInfo, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
