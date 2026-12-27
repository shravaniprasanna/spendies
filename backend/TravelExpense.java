
public class TravelExpense extends Expense {

    public TravelExpense(int id, double amount, String description, String date) {
        super(id, amount, description, date);
    }

    @Override
    public String getCategory() {
        return "Travel";
    }
}
