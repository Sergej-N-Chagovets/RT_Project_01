import { expect } from "chai";
import { ethers, deployments } from "hardhat";
import { YourContract } from "../typechain-types"; // если typechain настроен
import { Signer } from "ethers";

describe("YourContract (Library)", function () {
  let deployer: Signer;
  let other: Signer;
  let lib: YourContract;
  let deployerAddr: string;

  beforeEach(async () => {
    [deployer, other] = await ethers.getSigners();
    deployerAddr = await deployer.getAddress();

    // если используешь hardhat-deploy:
    await deployments.fixture(["YourContract"]);
    const contract = await ethers.getContract("YourContract", deployer);
    lib = contract as unknown as YourContract;
  });

  it("deploys and sets owner", async () => {
    expect(await lib.owner()).to.equal(deployerAddr);
  });

  it("registers staff and disallows duplicate badge", async () => {
    const tx = await lib.registerStaff(12345, await other.getAddress(), "Alice", "ID-ALICE");
    await tx.wait();

    const found = await lib.findStaffByBadge(12345);
    expect(found.staffId).to.be.gt(0);
    expect(found.name).to.equal("Alice");

    await expect(lib.registerStaff(12345, await other.getAddress(), "Bob", "ID-BOB")).to.be.revertedWith("Badge already used");
  });

  it("adds a book and finds by isbn", async () => {
    const isbn = "978-0-123456-47-2";
    const addTx = await lib.addBook(isbn, "Intro to Solidity", "S. Author", 1, 2, "Main Hall", 10, 2, 5);
    const receipt = await addTx.wait();
    // parse event for bookId
    const bookAdded = receipt.events?.find((e) => e.event === "BookAdded");
    expect(bookAdded).to.not.be.undefined;

    const ids = await lib.findBooksByISBN(isbn);
    expect(ids.length).to.equal(1);
    const bookId = ids[0];

    const book = await lib.getBook(bookId);
    expect(book.title).to.equal("Intro to Solidity");
    expect(book.building).to.equal(1);
  });

  it("checkout and return flow works", async () => {
    // register staff
    const tx1 = await lib.registerStaff(22222, await other.getAddress(), "Bob", "ID-BOB");
    await tx1.wait();

    // add book
    const addTx = await lib.addBook("isbn-xx", "Borrowable Book", "Author", 1, 1, "Hall", 1, 1, 1);
    const r = await addTx.wait();
    const ids = await lib.findBooksByISBN("isbn-xx");
    const bookId = ids[0];

    const staffInfo = await lib.findStaffByBadge(22222);
    const staffId = staffInfo.staffId;

    await lib.checkoutBook(bookId, staffId);
    const bAfter = await lib.getBook(bookId);
    expect(bAfter.checkedOut).to.equal(true);
    expect(bAfter.checkedOutByStaffId).to.equal(staffId);

    await lib.returnBook(bookId);
    const b2 = await lib.getBook(bookId);
    expect(b2.checkedOut).to.equal(false);
    expect(b2.checkedOutByStaffId).to.equal(0);
  });

  it("only owner/admin can add book", async () => {
    // try to call addBook from other signer
    const otherLib = lib.connect(other);
    await expect(otherLib.addBook("x", "x", "x", 1, 1, "h", 1, 1, 1)).to.be.revertedWith("Only admin/owner");
  });
});
