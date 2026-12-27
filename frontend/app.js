
const form = document.getElementById("expenseForm");
const allowanceForm = document.getElementById("allowanceForm");

const expenseList = document.getElementById("expenseList");
const totalDisplay = document.getElementById("total");
const monthlyTotalDisplay = document.getElementById("monthlyTotal");

const searchInput = document.getElementById("searchExpense");
const categoryFilter = document.getElementById("categoryFilter");

let expenses = [];
let allowance = null;

const categoryColors = [
    "#6379D8",
    "#87A6D9",
    "#86BDA6",
    "#8791BD",
    "#A0B6CB",
    "#6B9EAF",
    "#A8AFC4"
];


// BASIC HELPERS

function formatCurrency(amount) {
    return Number(amount).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getCurrentMonth() {
    return localDateString().slice(0, 7);
}

function getDateDifference(start, end) {
    const first = new Date(`${start}T00:00:00`);
    const second = new Date(`${end}T00:00:00`);

    return Math.round((second - first) / 86400000);
}

function formatDate(value) {
    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


// ALLOWANCE CYCLE

function getCycleExpenses() {
    if (!allowance) {
        return [];
    }

    return expenses.filter(expense =>
        expense.date >= allowance.receivedDate &&
        expense.date < allowance.nextAllowanceDate
    );
}

function getSum(list) {
    return list.reduce(
        (sum, expense) => sum + Number(expense.amount),
        0
    );
}


// UPDATE DASHBOARD

function updateDashboard() {

    const total = getSum(expenses);

    const thisMonth = expenses.filter(expense =>
        expense.date.startsWith(getCurrentMonth())
    );

    totalDisplay.textContent = formatCurrency(total);
    monthlyTotalDisplay.textContent = formatCurrency(getSum(thisMonth));

    if (!allowance) {
        document.getElementById("remainingAllowance").textContent = "—";
        document.getElementById("cycleSpent").textContent = "—";
        document.getElementById("daysLeft").textContent = "—";
        document.getElementById("dailyLimit").textContent = "—";

        document.getElementById("allowanceCaption").textContent =
            "Your money era starts here";

        document.getElementById("allowanceStatus").textContent =
            "Set your allowance to see your spending progress.";

        document.getElementById("allowanceProgressLabel").textContent = "0%";
        document.getElementById("allowanceProgress").style.width = "0%";

        document.getElementById("welcomeMessage").textContent =
            "Ayyo, set your allowance and let's plan the damage.";

        updateCategoryBreakdown([]);
        return;
    }

    const cycleExpenses = getCycleExpenses();
    const spent = getSum(cycleExpenses);

    const remaining = allowance.amount - spent;

    const today = localDateString();
    const daysLeft = getDateDifference(
        today,
        allowance.nextAllowanceDate
    );

    const receivedInFuture = today < allowance.receivedDate;
    const cycleEnded = daysLeft < 0;
    const progress = Math.min(
        100,
        Math.max(0, (spent / allowance.amount) * 100)
    );

    document.getElementById("remainingAllowance").textContent =
        formatCurrency(remaining);

    document.getElementById("cycleSpent").textContent =
        formatCurrency(spent);

    document.getElementById("allowanceProgress").style.width =
        `${progress}%`;

    document.getElementById("allowanceProgressLabel").textContent =
        `${Math.round(progress)}%`;

    if (receivedInFuture) {
        document.getElementById("daysLeft").textContent =
            "Not started";

        document.getElementById("dailyLimit").textContent = "—";

        document.getElementById("allowanceStatus").textContent =
            `Your allowance cycle starts on ${formatDate(allowance.receivedDate)}.`;

        document.getElementById("allowanceCaption").textContent =
            "Your allowance is coming.";

        document.getElementById("welcomeMessage").textContent =
            "Money incoming. We love to see it.";

    } else if (cycleEnded) {

        document.getElementById("daysLeft").textContent = "Due";

        document.getElementById("dailyLimit").textContent = "—";

        document.getElementById("allowanceStatus").textContent =
            "Your allowance cycle has ended. Update your next allowance dates.";

        document.getElementById("allowanceCaption").textContent =
            "Next allowance is due.";

        document.getElementById("welcomeMessage").textContent =
            "New cycle time. Ayyo, let's reset.";

    } else {

        const daysRemaining = Math.max(1, daysLeft);
        const dailyGuide = remaining / daysRemaining;

        document.getElementById("daysLeft").textContent =
            daysLeft === 0 ? "Today" : daysLeft;

        document.getElementById("dailyLimit").textContent =
            remaining >= 0
                ? formatCurrency(dailyGuide)
                : "Over budget";

        document.getElementById("allowanceCaption").textContent =
            remaining >= 0
                ? "Money still available."
                : "You've spent beyond this allowance.";

        document.getElementById("allowanceStatus").textContent =
            remaining >= 0
                ? `${formatCurrency(spent)} spent. ${formatCurrency(remaining)} left until your next allowance.`
                : `You're ${formatCurrency(Math.abs(remaining))} over your allowance.`;

        document.getElementById("welcomeMessage").textContent =
            remaining >= 0
                ? "Okay maga. Let's make it till payday."
                : "Guruuu, looks like we need a little reset.";
    }

    updateCategoryBreakdown(cycleExpenses);
}


// LOAD ALLOWANCE FROM JAVA

async function loadAllowance() {
    try {
        const response = await fetch("/api/allowance");

        if (!response.ok) {
            throw new Error("Could not load allowance");
        }

        const data = await response.json();

        if (data.hasAllowance) {
            allowance = {
                amount: Number(data.amount),
                receivedDate: data.receivedDate,
                nextAllowanceDate: data.nextAllowanceDate
            };

            document.getElementById("allowanceAmount").value =
                allowance.amount;

            document.getElementById("receivedDate").value =
                allowance.receivedDate;

            document.getElementById("nextAllowanceDate").value =
                allowance.nextAllowanceDate;
        } else {
            allowance = null;
        }

        updateDashboard();

    } catch (error) {
        console.error("Allowance loading error:", error);

        document.getElementById("allowanceMessage").textContent =
            "Could not load allowance. Check your Java server.";

        document.getElementById("allowanceMessage").className =
            "message error";
    }
}


// SAVE ALLOWANCE

allowanceForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const amount = Number(
        document.getElementById("allowanceAmount").value
    );

    const receivedDate =
        document.getElementById("receivedDate").value;

    const nextAllowanceDate =
        document.getElementById("nextAllowanceDate").value;

    const message = document.getElementById("allowanceMessage");

    if (!Number.isFinite(amount) || amount <= 0 ||
        !receivedDate || !nextAllowanceDate) {

        message.textContent = "Please enter all allowance details correctly.";
        message.className = "message error";
        return;
    }

    if (nextAllowanceDate <= receivedDate) {
        message.textContent =
            "Your next allowance date must be after the received date.";

        message.className = "message error";
        return;
    }

    try {
        const response = await fetch("/api/allowance", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                amount,
                receivedDate,
                nextAllowanceDate
            })
        });

        if (!response.ok) {
            throw new Error("Could not save allowance");
        }

        await loadAllowance();

        message.textContent = "Allowance saved. Now let's make it last.";
        message.className = "message";

    } catch (error) {
        console.error(error);

        message.textContent =
            "Unable to save allowance. Please try again.";

        message.className = "message error";
    }
});


// CATEGORY BREAKDOWN

function updateCategoryBreakdown(list) {
    const container = document.getElementById("categoryBreakdown");
    const note = document.getElementById("topCategory");

    container.innerHTML = "";

    if (list.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent =
            "No spending in this cycle yet. Look at you.";

        container.appendChild(message);
        note.textContent = "";
        return;
    }

    const totals = {};

    list.forEach(expense => {
        totals[expense.category] =
            (totals[expense.category] || 0) +
            Number(expense.amount);
    });

    const categories = Object.entries(totals)
        .sort((a, b) => b[1] - a[1]);

    const highest = categories[0];

    categories.forEach(([category, amount], index) => {

        const percentage = (amount / highest[1]) * 100;

        const row = document.createElement("div");
        row.className = "breakdown-row";

        const label = document.createElement("div");
        label.className = "breakdown-label";

        const name = document.createElement("span");
        name.className = "breakdown-name";
        name.textContent = category;

        const value = document.createElement("span");
        value.className = "breakdown-amount";
        value.textContent = formatCurrency(amount);

        label.append(name, value);

        const track = document.createElement("div");
        track.className = "breakdown-track";

        const fill = document.createElement("div");
        fill.className = "breakdown-fill";

        fill.style.width = `${percentage}%`;
        fill.style.background =
            categoryColors[index % categoryColors.length];

        track.appendChild(fill);
        row.append(label, track);

        container.appendChild(row);
    });

    note.textContent =
        `Biggest spending category: ${highest[0]}. There's the tea.`;
}


// DISPLAY EXPENSES

function displayExpenses() {
    expenseList.innerHTML = "";

    const search = searchInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;

    const filteredExpenses = expenses
        .filter(expense => {

            const matchesSearch =
                expense.description.toLowerCase().includes(search);

            const matchesCategory =
                selectedCategory === "All" ||
                expense.category === selectedCategory;

            return matchesSearch && matchesCategory;
        })
        .sort((a, b) =>
            b.date.localeCompare(a.date)
        );

    if (filteredExpenses.length === 0) {

        const empty = document.createElement("p");
        empty.className = "empty-message";

        empty.textContent = expenses.length === 0
            ? "No expenses yet. Log your first one."
            : "No matching expenses found.";

        expenseList.appendChild(empty);
        return;
    }

    filteredExpenses.forEach(expense => {

        const item = document.createElement("div");
        item.className = "expense-item";

        const details = document.createElement("div");
        details.className = "expense-details";

        const title = document.createElement("strong");
        title.className = "expense-title";
        title.textContent = expense.description;

        const date = document.createElement("p");
        date.className = "expense-info";
        date.textContent = formatDate(expense.date);

        const category = document.createElement("span");
        category.className = "expense-category";
        category.textContent = expense.category;

        details.append(title, date, category);

        const right = document.createElement("div");
        right.className = "expense-right";

        const amount = document.createElement("strong");
        amount.className = "expense-amount";
        amount.textContent = formatCurrency(expense.amount);

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-button";
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteExpense(expense.id);
        });

        right.append(amount, deleteButton);

        item.append(details, right);
        expenseList.appendChild(item);
    });
}


// LOAD EXPENSES FROM JAVA

async function loadExpenses() {
    try {
        const response = await fetch("/api/expenses");

        if (!response.ok) {
            throw new Error("Could not load expenses");
        }

        expenses = await response.json();

        if (!Array.isArray(expenses)) {
            throw new Error("Invalid expense data");
        }

        displayExpenses();
        updateDashboard();

    } catch (error) {
        console.error(error);
        expenseList.textContent =
            "Unable to connect to the Java server.";
    }
}


// ADD EXPENSE

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const expense = {
        amount: Number(document.getElementById("amount").value),
        description: document.getElementById("description").value.trim(),
        category: document.getElementById("category").value,
        date: document.getElementById("date").value
    };

    if (
        !Number.isFinite(expense.amount) ||
        expense.amount <= 0 ||
        !expense.description ||
        !expense.category ||
        !expense.date
    ) {
        alert("Please fill in all expense details correctly.");
        return;
    }

    try {
        const response = await fetch("/api/expenses", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(expense)
        });

        if (!response.ok) {
            throw new Error("Could not add expense");
        }

        form.reset();
        document.getElementById("date").value = localDateString();

        await loadExpenses();

    } catch (error) {
        console.error(error);
        alert("Unable to add expense.");
    }
});


// DELETE EXPENSE

async function deleteExpense(id) {
    if (!confirm("Delete this expense?")) {
        return;
    }

    try {
        const response = await fetch("/api/expenses/" + id, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Could not delete expense");
        }

        await loadExpenses();

    } catch (error) {
        console.error(error);
        alert("Unable to delete expense.");
    }
}


// SEARCH AND FILTER

searchInput.addEventListener("input", displayExpenses);
categoryFilter.addEventListener("change", displayExpenses);


// INITIAL SETUP

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

document.getElementById("date").value = localDateString();
document.getElementById("receivedDate").value = localDateString();

loadAllowance();
loadExpenses();
