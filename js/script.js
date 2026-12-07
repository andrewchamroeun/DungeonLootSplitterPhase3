// One key stores the complete application state.
const STORAGE_KEY = "lootSplitterState";

// Shared application state. The loot array remains the source of truth.
let loot = [];
let partySize = 1;

const partySizeInput = document.getElementById("party-size");
const lootNameInput = document.getElementById("loot-name");
const lootValueInput = document.getElementById("loot-value");
const lootQuantityInput = document.getElementById("loot-quantity");

const partyMessage = document.getElementById("party-message");
const addMessage = document.getElementById("add-message");
const splitMessage = document.getElementById("split-message");

const addLootButton = document.getElementById("add-loot-button");
const splitLootButton = document.getElementById("split-loot-button");
const resetAllButton = document.getElementById("reset-all-button");

const noLootMessage = document.getElementById("no-loot-message");
const lootTable = document.getElementById("loot-table");
const lootRows = document.getElementById("loot-rows");
const listTotalRow = document.getElementById("list-total-row");
const listTotal = document.getElementById("list-total");
const results = document.getElementById("results");
const splitTotal = document.getElementById("split-total");
const perMember = document.getElementById("per-member");

// Display a message without using browser dialogs.
function showMessage(element, message, type) {
    element.textContent = message;
    element.className = "message";

    if (type !== "") {
        element.classList.add(type);
    }
}

// Check the currently visible party-size input.
function isPartySizeValid() {
    const rawPartySize = partySizeInput.value;
    const currentPartySize = Number(rawPartySize);

    return rawPartySize !== "" &&
        Number.isInteger(currentPartySize) &&
        currentPartySize >= 1 &&
        partySizeInput.validity.valid;
}

// Save the complete valid application state as one JSON string.
function saveState() {
    const state = {
        loot: loot,
        partySize: partySize
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Check whether one restored loot entry has the required structure and values.
function isLootItemValid(item) {
    return item !== null &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        typeof item.name === "string" &&
        item.name.trim() !== "" &&
        typeof item.value === "number" &&
        Number.isFinite(item.value) &&
        item.value >= 0 &&
        typeof item.quantity === "number" &&
        Number.isInteger(item.quantity) &&
        item.quantity >= 1;
}

// Retrieve, parse, and validate saved state before the first render.
function restoreState() {
    const savedState = localStorage.getItem(STORAGE_KEY);

    if (savedState === null) {
        loot = [];
        partySize = 1;
        partySizeInput.value = partySize;
        return;
    }

    try {
        const parsed = JSON.parse(savedState);

        // The overall state must be a non-null object with a loot array.
        if (parsed === null ||
            typeof parsed !== "object" ||
            Array.isArray(parsed) ||
            !Array.isArray(parsed.loot)) {
            loot = [];
            partySize = 1;
            partySizeInput.value = partySize;
            return;
        }

        // Keep valid entries and discard invalid entries one at a time.
        loot = [];
        for (let i = 0; i < parsed.loot.length; i++) {
            if (isLootItemValid(parsed.loot[i])) {
                loot.push({
                    name: parsed.loot[i].name.trim(),
                    value: parsed.loot[i].value,
                    quantity: parsed.loot[i].quantity
                });
            }
        }

        // An invalid saved party size falls back to the required default.
        if (Number.isInteger(parsed.partySize) && parsed.partySize >= 1) {
            partySize = parsed.partySize;
        } else {
            partySize = 1;
        }

        partySizeInput.value = partySize;
    } catch (error) {
        // Malformed JSON must not prevent the application from starting.
        loot = [];
        partySize = 1;
        partySizeInput.value = partySize;
    }
}

// Validate each field before changing the shared loot array.
function addLoot() {
    const name = lootNameInput.value.trim();
    const rawValue = lootValueInput.value;
    const value = Number(rawValue);
    const rawQuantity = lootQuantityInput.value;
    const quantity = Number(rawQuantity);

    if (name === "") {
        showMessage(addMessage, "Please enter a loot name.", "error");
        lootNameInput.focus();
        return;
    }

    if (rawValue === "" || !Number.isFinite(value) || value < 0 ||
        !lootValueInput.validity.valid) {
        showMessage(addMessage, "Enter a valid loot value of $0.00 or more.", "error");
        lootValueInput.focus();
        return;
    }

    if (rawQuantity === "" || !Number.isInteger(quantity) || quantity < 1 ||
        !lootQuantityInput.validity.valid) {
        showMessage(addMessage, "Enter a whole-number quantity of at least 1.", "error");
        lootQuantityInput.focus();
        return;
    }

    loot.push({
        name: name,
        value: Math.round(value * 100) / 100,
        quantity: quantity
    });

    showMessage(addMessage, name + " was added to the loot list.", "success");
    lootNameInput.value = "";
    lootValueInput.value = "";
    lootQuantityInput.value = "";
    lootNameInput.focus();

    // Save after the valid mutation and before rendering.
    saveState();
    updateUI();
}

// Remove one selected item, save the mutation, and render the new state.
function removeLoot(index) {
    loot.splice(index, 1);
    showMessage(addMessage, "The selected item was removed.", "success");
    saveState();
    updateUI();
}

// A valid party-size change updates persistent state.
// Invalid temporary input changes the visible validation state only.
function handlePartySizeInput() {
    if (isPartySizeValid()) {
        partySize = Number(partySizeInput.value);
        saveState();
    }

    updateUI();
}

// Reset memory and persistent storage to the default application state.
function resetAll() {
    loot = [];
    partySize = 1;
    partySizeInput.value = partySize;
    localStorage.removeItem(STORAGE_KEY);

    showMessage(addMessage, "", "");
    showMessage(partyMessage, "", "");
    showMessage(splitMessage, "The application has been reset.", "success");
    updateUI();
}

// Calculate and render the entire interface from current in-memory state.
// This function does not read from or write to localStorage.
function updateUI() {
    let total = 0;

    // Calculate value multiplied by quantity for every loot object.
    for (let i = 0; i < loot.length; i++) {
        total += loot[i].value * loot[i].quantity;
    }

    const hasLoot = loot.length > 0;
    const validVisiblePartySize = isPartySizeValid();

    // Rebuild the loot list from the current array.
    lootRows.innerHTML = "";

    if (hasLoot) {
        noLootMessage.classList.add("hidden");
        lootTable.classList.remove("hidden");
        listTotalRow.classList.remove("hidden");

        for (let i = 0; i < loot.length; i++) {
            const row = document.createElement("div");
            row.className = "loot-row";
            row.setAttribute("role", "row");

            const nameCell = document.createElement("div");
            nameCell.className = "loot-cell";
            nameCell.setAttribute("role", "cell");
            nameCell.textContent = loot[i].name;

            const valueCell = document.createElement("div");
            valueCell.className = "loot-cell";
            valueCell.setAttribute("role", "cell");
            valueCell.textContent = "$" + loot[i].value.toFixed(2);

            const quantityCell = document.createElement("div");
            quantityCell.className = "loot-cell";
            quantityCell.setAttribute("role", "cell");
            quantityCell.textContent = loot[i].quantity;

            const actionCell = document.createElement("div");
            actionCell.className = "loot-cell";
            actionCell.setAttribute("role", "cell");

            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.textContent = "Remove";
            removeButton.setAttribute("aria-label", "Remove " + loot[i].name);
            removeButton.addEventListener("click", function () {
                removeLoot(i);
            });

            actionCell.appendChild(removeButton);
            row.appendChild(nameCell);
            row.appendChild(valueCell);
            row.appendChild(quantityCell);
            row.appendChild(actionCell);
            lootRows.appendChild(row);
        }

        listTotal.textContent = "$" + total.toFixed(2);
    } else {
        noLootMessage.classList.remove("hidden");
        lootTable.classList.add("hidden");
        listTotalRow.classList.add("hidden");
    }

    // The visible input must be valid before a split can be displayed.
    const canSplit = hasLoot && validVisiblePartySize;
    splitLootButton.disabled = !canSplit;

    if (canSplit) {
        const currentPartySize = Number(partySizeInput.value);
        const share = total / currentPartySize;

        splitTotal.textContent = "$" + total.toFixed(2);
        perMember.textContent = "$" + share.toFixed(2);
        results.classList.remove("hidden");
        showMessage(partyMessage, "", "");
        showMessage(splitMessage, "The split updates automatically when the loot or party size changes.", "success");
    } else {
        results.classList.add("hidden");

        if (hasLoot && !validVisiblePartySize) {
            showMessage(partyMessage, "Enter a whole-number party size of at least 1 to see the split.", "error");
        } else {
            showMessage(partyMessage, "", "");
        }

        if (!hasLoot) {
            showMessage(splitMessage, "Add at least one loot item to enable splitting.", "");
        } else if (validVisiblePartySize) {
            showMessage(splitMessage, "The split result is unavailable.", "");
        } else {
            showMessage(splitMessage, "The split result is hidden until the party size is valid.", "");
        }
    }
}

// Register all event listeners in the external JavaScript file.
addLootButton.addEventListener("click", addLoot);
splitLootButton.addEventListener("click", updateUI);
resetAllButton.addEventListener("click", resetAll);
partySizeInput.addEventListener("input", handlePartySizeInput);
partySizeInput.addEventListener("change", handlePartySizeInput);

// The defer attribute makes the DOM available before this initialization.
// Restore state first so the first render displays the saved application state.
restoreState();
updateUI();
