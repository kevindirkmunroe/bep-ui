import Modal from "./Modal";
import S3ImageUploader from "./dashboard/S3ImageUploader";
import React, {useState} from "react";

export function FavoriteImageUploader({onImageUploaded, onClose}) {

    const [imageName, setImageName] = useState<string>("");

    const handleImageUpload = (newImageUrl: string) => {
        console.log(`[FavoriteImageUploader] new URL=${newImageUrl}`);
        if(!newImageUrl){
            return;
        }
        const newImage = {
            name: imageName,
            url: newImageUrl
        }
        onImageUploaded(newImage);
    }

    return (
        <Modal onClose={() => onClose()}>
            <h3>Upload New Image</h3>
            <div>
                Image Name: <input type={'text'}
                                   onChange={e => setImageName( e.target.value)}>
                            </input>
            </div>
            <S3ImageUploader currImage={""} onUploadSuccess={handleImageUpload} />
            <button className={"btn btn-secondary"} onClick={() => onClose()}>Close</button>
        </Modal>
    )
}
