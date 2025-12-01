// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/// @title Corporate Library Registry
/// @notice Управляет каталогом книг, их физическим расположением и регистрацией сотрудников/читателей
contract YourContract {
    address public owner;
    uint256 public nextBookId;
    uint256 public nextStaffId;

    constructor() {
        owner = msg.sender;
        nextBookId = 1;
        nextStaffId = 1;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    // ----- Types -----
    struct Location {
        uint16 building; // корпус (номер)
        uint8 floor;     // этаж
        string hall;     // зал/отдел
        uint16 shelf;    // стеллаж
        uint16 row;      // ряд
        uint16 pos;      // № в ряду
    }

    struct Book {
        uint256 id;
        string isbn;
        string title;
        string author;
        Location location;
        bool exists;
        bool checkedOut;
        uint256 checkedOutByStaffId; // 0 if not checked out
    }

    struct Staff {
        uint256 staffId;
        uint32 badge;      // 5-digit badge (but stored in 32 bits)
        address account;   // optional ethereum account
        string name;
        string idDoc;      // arbitrary identity doc / card
        bool active;
        bool exists;
    }

    // ----- Storage -----
    mapping(uint256 => Book) public books; // bookId -> Book
    mapping(bytes32 => uint256[]) internal isbnIndex; // isbn -> array of bookIds
    mapping(uint256 => Staff) public staffById; // staffId -> Staff
    mapping(uint32 => uint256) public staffIdByBadge; // badge -> staffId (0 = none)

    // Admins (optional additional accounts)
    mapping(address => bool) public admins;

    // ----- Events -----
    event BookAdded(uint256 indexed bookId, string isbn, string title);
    event BookLocationUpdated(uint256 indexed bookId, Location location);
    event StaffRegistered(uint256 indexed staffId, uint32 badge, string name);
    event BookCheckedOut(uint256 indexed bookId, uint256 indexed staffId);
    event BookReturned(uint256 indexed bookId, uint256 indexed staffId);
    event AdminSet(address indexed account, bool allowed);

    // ----- Admin management -----
    function setAdmin(address account, bool allowed) external onlyOwner {
        admins[account] = allowed;
        emit AdminSet(account, allowed);
    }

    modifier onlyAdminOrOwner() {
        require(msg.sender == owner || admins[msg.sender], "Only admin/owner");
        _;
    }

    // ----- Book management -----
    /// @notice Добавляет книгу и её местоположение
    function addBook(
        string calldata isbn,
        string calldata title,
        string calldata author,
        uint16 building,
        uint8 floor,
        string calldata hall,
        uint16 shelf,
        uint16 row,
        uint16 pos
    ) external onlyAdminOrOwner returns (uint256) {
        uint256 id = nextBookId++;
        Location memory loc = Location(building, floor, hall, shelf, row, pos);
        books[id] = Book({
            id: id,
            isbn: isbn,
            title: title,
            author: author,
            location: loc,
            exists: true,
            checkedOut: false,
            checkedOutByStaffId: 0
        });

        bytes32 key = keccak256(bytes(isbn));
        isbnIndex[key].push(id);

        emit BookAdded(id, isbn, title);
        return id;
    }

    function updateBookLocation(
        uint256 bookId,
        uint16 building,
        uint8 floor,
        string calldata hall,
        uint16 shelf,
        uint16 row,
        uint16 pos
    ) external onlyAdminOrOwner {
        require(books[bookId].exists, "No such book");
        books[bookId].location = Location(building, floor, hall, shelf, row, pos);
        emit BookLocationUpdated(bookId, books[bookId].location);
    }

    // ----- Staff management -----
    /// @notice Регистрирует сотрудника/читателя. badge должен быть уникален в системе.
    function registerStaff(uint32 badge, address account, string calldata name, string calldata idDoc) external onlyAdminOrOwner returns (uint256) {
        require(badge != 0, "Badge=0 not allowed");
        require(staffIdByBadge[badge] == 0, "Badge already used");

        uint256 sid = nextStaffId++;
        staffById[sid] = Staff({
            staffId: sid,
            badge: badge,
            account: account,
            name: name,
            idDoc: idDoc,
            active: true,
            exists: true
        });
        staffIdByBadge[badge] = sid;
        emit StaffRegistered(sid, badge, name);
        return sid;
    }

    function deactivateStaff(uint256 staffId) external onlyAdminOrOwner {
        require(staffById[staffId].exists, "No such staff");
        staffById[staffId].active = false;
    }

    // ----- Borrowing -----
    /// @notice Выдать книгу сотруднику через staffId
    function checkoutBook(uint256 bookId, uint256 staffId) external onlyAdminOrOwner {
        require(books[bookId].exists, "No such book");
        require(!books[bookId].checkedOut, "Already checked out");
        require(staffById[staffId].exists && staffById[staffId].active, "Invalid staff");
        books[bookId].checkedOut = true;
        books[bookId].checkedOutByStaffId = staffId;
        emit BookCheckedOut(bookId, staffId);
    }

    function returnBook(uint256 bookId) external onlyAdminOrOwner {
        require(books[bookId].exists, "No such book");
        require(books[bookId].checkedOut, "Not checked out");
        uint256 sid = books[bookId].checkedOutByStaffId;
        books[bookId].checkedOut = false;
        books[bookId].checkedOutByStaffId = 0;
        emit BookReturned(bookId, sid);
    }

    // ----- Views -----
    function getBook(uint256 bookId) external view returns (
        uint256 id,
        string memory isbn,
        string memory title,
        string memory author,
        uint16 building,
        uint8 floor,
        string memory hall,
        uint16 shelf,
        uint16 row,
        uint16 pos,
        bool checkedOut,
        uint256 checkedOutByStaffId
    ) {
        require(books[bookId].exists, "No such book");
        Book storage b = books[bookId];
        return (
            b.id,
            b.isbn,
            b.title,
            b.author,
            b.location.building,
            b.location.floor,
            b.location.hall,
            b.location.shelf,
            b.location.row,
            b.location.pos,
            b.checkedOut,
            b.checkedOutByStaffId
        );
    }

    function findBooksByISBN(string calldata isbn) external view returns (uint256[] memory) {
        return isbnIndex[keccak256(bytes(isbn))];
    }

    function findStaffByBadge(uint32 badge) external view returns (uint256 staffId, address account, string memory name, string memory idDoc, bool active) {
        uint256 sid = staffIdByBadge[badge];
        require(sid != 0, "Badge not found");
        Staff storage s = staffById[sid];
        return (s.staffId, s.account, s.name, s.idDoc, s.active);
    }
}
