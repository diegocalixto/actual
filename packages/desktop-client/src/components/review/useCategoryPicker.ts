import { pushModal } from '#modals/modalsSlice';
import { useDispatch } from '#redux';

/** Opens the app's own category list and hands back the one chosen. */
export function useCategoryPicker(): (
  title: string,
  onPick: (categoryId: string) => void,
) => void {
  const dispatch = useDispatch();
  return (title, onPick) => {
    dispatch(
      pushModal({
        modal: {
          name: 'category-autocomplete',
          options: {
            title,
            onSelect: categoryId => {
              if (categoryId) {
                onPick(categoryId);
              }
            },
          },
        },
      }),
    );
  };
}
