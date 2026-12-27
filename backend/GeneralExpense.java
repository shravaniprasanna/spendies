
public class GeneralExpense extends Expense {

    private String category;

    public GeneralExpense(int id, double amount, String description,
                          String date, String category) {
        super(id, amount, description, date);
        this.category = category;
    }

    @Override
    public String getCategory() {
        return category;
    }
}
