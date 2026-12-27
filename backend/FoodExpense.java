
public class FoodExpense extends Expense {

    public FoodExpense(int id, double amount, String description, String date) {
        super(id, amount, description, date);
    }

    @Override
    public String getCategory() {
        return "Food";
    }
}
