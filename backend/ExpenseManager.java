
import java.util.ArrayList;
import java.io.*;

public class ExpenseManager {

    private ArrayList<Expense> expenses = new ArrayList<>();
    private int nextId = 1;

    public ExpenseManager() {
        loadExpenses();
    }

    public void addExpense(Expense expense) {
        expenses.add(expense);
        saveExpenses();
    }

    public void deleteExpense(int id) {
        expenses.removeIf(expense -> expense.getId() == id);
        saveExpenses();
    }

    public ArrayList<Expense> getExpenses() {
        return expenses;
    }

    public double getTotal() {
        double total = 0;

        for (Expense expense : expenses) {
            total += expense.getAmount();
        }

        return total;
    }

    private void saveExpenses() {
        try (PrintWriter writer = new PrintWriter("data/expenses.txt")) {
            for (Expense expense : expenses) {
                writer.println(
                    expense.getId() + "|" +
                    expense.getAmount() + "|" +
                    expense.getDescription().replace("|", "/") + "|" +
                    expense.getDate() + "|" +
                    expense.getCategory()
                );
            }
        } catch (IOException e) {
            System.out.println("Error saving expenses.");
        }
    }

    private void loadExpenses() {
        File file = new File("data/expenses.txt");

        if (!file.exists()) return;

        try (BufferedReader reader = new BufferedReader(new FileReader(file))) {
            String line;

            while ((line = reader.readLine()) != null) {
                String[] parts = line.split("\\|", 5);

                int id = Integer.parseInt(parts[0]);
                double amount = Double.parseDouble(parts[1]);
                String description = parts[2];
                String date = parts[3];
                String category = parts[4];

                if (category.equals("Food")) {
    expenses.add(new FoodExpense(id, amount, description, date));

} else if (category.equals("Travel")) {
    expenses.add(new TravelExpense(id, amount, description, date));

} else {
    expenses.add(new GeneralExpense(
        id, amount, description, date, category
    ));
}
            

                nextId = Math.max(nextId, id + 1);
            }
        } catch (Exception e) {
            System.out.println("Error loading expenses.");
        }
    }

    public int getNextId() {
        return nextId++;
    }
}

